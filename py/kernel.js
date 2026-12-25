// Small Python kernel of the app: runs code, records a step-by-step trace, checks exercises.
self.KERNEL = String.raw`import sys, io, json, ast, traceback, types, builtins, math

MAX_OUT = 20000

class _Limit(io.StringIO):
    def write(self, s):
        if self.tell() > MAX_OUT:
            raise RuntimeError("too much output")
        return super().write(s)

_turtle = []

def _make_turtle():
    m = types.ModuleType("turtle")
    class Turtle:
        def __init__(self, *a, **k):
            self._x = self._y = 0.0; self._h = 0.0; self._pen = True
            self._c = "#7a55e0"; self._fc = "#f0a3d3"; self._w = 3; self._fill = None
        def _go(self, x, y):
            if self._pen:
                _turtle.append(["l", self._x, self._y, x, y, self._c, self._w])
            self._x, self._y = x, y
            if self._fill is not None: self._fill.append([x, y])
            if len(_turtle) > 20000: raise RuntimeError("too many turtle moves")
        def forward(self, d):
            r = math.radians(self._h); self._go(self._x + d*math.cos(r), self._y + d*math.sin(r))
        fd = forward
        def backward(self, d): self.forward(-d)
        bk = back = backward
        def left(self, a): self._h = (self._h + a) % 360
        lt = left
        def right(self, a): self._h = (self._h - a) % 360
        rt = right
        def goto(self, x, y=None):
            if y is None: x, y = x
            self._go(float(x), float(y))
        setpos = setposition = goto
        def setx(self, x): self.goto(x, self._y)
        def sety(self, y): self.goto(self._x, y)
        def home(self): self.goto(0, 0); self._h = 0.0
        def setheading(self, a): self._h = a % 360
        seth = setheading
        def heading(self): return self._h
        def position(self): return (self._x, self._y)
        pos = position
        def xcor(self): return self._x
        def ycor(self): return self._y
        def penup(self): self._pen = False
        pu = up = penup
        def pendown(self): self._pen = True
        pd = down = pendown
        def _col(self, c):
            if len(c) == 1: c = c[0]
            if isinstance(c, (tuple, list)):
                f = 255 if all(0 <= v <= 1 for v in c) else 1
                return "rgb(%d,%d,%d)" % tuple(int(v*f) for v in c)
            return str(c)
        def pencolor(self, *c): self._c = self._col(c)
        def fillcolor(self, *c): self._fc = self._col(c)
        def color(self, *c):
            if len(c) == 2: self._c, self._fc = self._col(c[:1]), self._col(c[1:])
            else: self._c = self._fc = self._col(c)
        def pensize(self, w): self._w = w
        width = pensize
        def begin_fill(self): self._fill = [[self._x, self._y]]
        def end_fill(self):
            if self._fill: _turtle.append(["f", self._fill, self._fc])
            self._fill = None
        def circle(self, r, extent=360, steps=None):
            n = steps or max(8, int(abs(extent)/8)); a = extent/n; s = 2*r*math.sin(math.radians(a/2))
            self.left(a/2)
            for _ in range(n): self.forward(s); self.left(a)
            self.right(a/2)
        def dot(self, size=8, *c): _turtle.append(["d", self._x, self._y, size/2, self._col(c) if c else self._c])
        def write(self, t, *a, **k): _turtle.append(["t", self._x, self._y, str(t), self._c])
        def _nop(self, *a, **k): return None
        speed = hideturtle = ht = showturtle = st = shape = shapesize = stamp = _nop
        def clear(self): _turtle.clear()
        reset = clear
    m.Turtle = m.Pen = m.RawTurtle = Turtle
    d = Turtle()
    for n in dir(Turtle):
        if not n.startswith("_"): setattr(m, n, getattr(d, n))
    class Screen:
        def __getattr__(self, n): return lambda *a, **k: None
    m.Screen = Screen
    for n in ("done", "mainloop", "exitonclick", "bgcolor", "title", "setup", "tracer", "update", "colormode"):
        setattr(m, n, lambda *a, **k: None)
    m.__all__ = [n for n in dir(m) if not n.startswith("_")]
    return m

def _val(v, d=0):
    try:
        if v is None: return {"t": "none", "v": "None"}
        if isinstance(v, bool): return {"t": "bool", "v": str(v)}
        if isinstance(v, int): return {"t": "int", "v": str(v)[:24]}
        if isinstance(v, float): return {"t": "float", "v": repr(v)[:24]}
        if isinstance(v, str): return {"t": "str", "v": repr(v)[:60]}
        if d > 2: return {"t": "obj", "v": type(v).__name__}
        if isinstance(v, (list, tuple, set, frozenset)):
            t = "list" if isinstance(v, list) else "tuple" if isinstance(v, tuple) else "set"
            return {"t": t, "n": len(v), "v": [_val(x, d+1) for x in list(v)[:14]]}
        if isinstance(v, dict):
            return {"t": "dict", "n": len(v), "v": [[_val(k, 3), _val(x, d+1)] for k, x in list(v.items())[:10]]}
        if isinstance(v, type): return {"t": "class", "v": v.__name__}
        if callable(v): return {"t": "func", "v": getattr(v, "__name__", "function") + "()"}
        if type(v).__module__ == "__main__" and hasattr(v, "__dict__"):
            return {"t": "inst", "c": type(v).__name__, "v": [[{"t": "attr", "v": k}, _val(x, d+1)] for k, x in list(vars(v).items())[:8]]}
        return {"t": "obj", "v": repr(v)[:40]}
    except Exception:
        return {"t": "obj", "v": type(v).__name__}

def _vars(ns):
    return [[k, _val(v)] for k, v in list(ns.items())
            if not k.startswith("_") and not isinstance(v, types.ModuleType)][:14]

def _error(e, name="<you>"):
    line = None
    if isinstance(e, SyntaxError) and e.filename == name: line = e.lineno
    else:
        for f in traceback.extract_tb(e.__traceback__):
            if f.filename == name: line = f.lineno
    msg = e.msg if isinstance(e, SyntaxError) else str(e)
    return {"type": type(e).__name__, "msg": msg, "line": line}

def _plots(show=True):
    # every open chart becomes a PNG picture
    plt = sys.modules.get("matplotlib.pyplot")
    if not plt: return []
    import base64
    pics = []
    if show:
        for n in plt.get_fignums()[:4]:
            b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=110, bbox_inches="tight"); pics.append(base64.b64encode(b.getvalue()).decode())
    plt.close("all"); return pics

def _run(code, stdin="", trace=False, check="", limit=400):
    _turtle.clear(); _plots(False)
    out = _Limit(); steps = []; err = None; lines = iter((stdin or "").split("\n") if stdin else [])
    def _input(prompt=""):
        out.write(str(prompt))
        try: r = next(lines)
        except StopIteration: raise EOFError("input() : no value left") from None
        out.write(r + "\n"); return r
    ns = {"__name__": "__main__", "__builtins__": builtins}
    main = types.ModuleType("__main__"); main.__dict__.update(ns); g = main.__dict__
    old = sys.stdout, sys.stderr, builtins.input, sys.modules.get("__main__")
    sys.stdout = out; sys.stderr = out; builtins.input = _input; sys.modules["__main__"] = main
    sys.modules["turtle"] = _make_turtle()
    class Stop(BaseException): pass
    pend = [None]; last = [None]
    def snap(fr):
        if pend[0] is not None and steps:
            s = steps[-1]; s["out"] = out.getvalue()[-1500:]; s["vars"] = _vars(g)
            if fr is not None and fr.f_code.co_name not in ("<module>",) and not fr.f_code.co_name.startswith("<"):
                s["loc"] = _vars(fr.f_locals); s["fn"] = fr.f_code.co_name
    def tr(fr, ev, arg):
        if fr.f_code.co_filename != "<you>": return None
        if fr.f_code.co_name.startswith("<") and fr.f_code.co_name != "<module>": return None
        if ev == "line":
            snap(fr)
            if steps and steps[-1]["line"] == fr.f_lineno and last[0] is fr: return tr  # a comprehension: one step
            last[0] = fr
            if len(steps) >= limit: raise Stop()
            steps.append({"line": fr.f_lineno, "vars": [], "out": ""}); pend[0] = 1
        elif ev == "return" and fr.f_code.co_name != "<module>":
            snap(fr)
            if steps and arg is not None: steps[-1]["ret"] = _val(arg)
        return tr
    checks = None
    try:
        tree = compile(code, "<you>", "exec")
        if trace: sys.settrace(tr)
        try: exec(tree, g)
        finally: sys.settrace(None)
    except Stop: err = {"type": "Limit", "msg": "", "line": None}
    except SystemExit: pass
    except BaseException as e: err = _error(e)
    text = out.getvalue()
    if trace: snap(None)
    imgs = []
    if check and not err:
        g2 = dict(g); g2["_out"] = text; g2["_code"] = code
        g2["_lines"] = [l.rstrip() for l in text.strip().split("\n")]
        try: exec(check, g2); checks = {"ok": True}
        except AssertionError as e: checks = {"ok": False, "msg": str(e)}
        except Exception as e: checks = {"ok": False, "msg": type(e).__name__ + ": " + str(e)}
    try: imgs = _plots()
    except Exception: pass
    sys.stdout, sys.stderr, builtins.input = old[:3]
    if old[3] is not None: sys.modules["__main__"] = old[3]
    return json.dumps({"out": text, "err": err, "steps": steps if trace else None, "turtle": list(_turtle), "check": checks, "imgs": imgs})
`;
