"""Generate small Harbor workloads with a separate event model. No guest text executes."""
import json
import random


def compact(data):
    return json.dumps(data, separators=(",", ":"))


def draw(k, r):
    pick, size = r.choice, r.randint
    n = size(1, 4)
    pid = r.randrange(n)
    a = pick([0, 255, r.randrange(256)])
    x = pick([-1, 0, 1, 3, 4, 15, 16, size(-8, 31)])
    op = pick(["OPEN", "SEEK", "READ", "WRITE", "CLOSE"])
    value = size(-300, 300)
    q, limit = size(1, 4), size(1, 40)
    frames = size(1, 6)
    count = size(0, 8)
    data = [r.randrange(256) for _ in range(count)]
    files = [data, [], [a]]
    f = r.randrange(3)
    fd = pick([None, [f, size(0, len(files[f]))]])
    pipe = [r.randrange(256) for _ in range(size(0, 2))]
    io = pick(["SEND", "RECV"])
    queue = list(range(n))
    r.shuffle(queue)
    rest = [p for p in queue if p != pid]
    cut = size(0, len(rest))
    readers, writers = rest[:cut], rest[cut:]
    trace = [size(-1, n - 1) for _ in range(size(0, 40))]
    states = r.choices("RUN SLEEP RECV SEND EXIT ADDR IO FAULT FULL".split(), k=n)
    if k in (1, 3, 5, 10, 25, 28, 30):
        choices = "SET SET ADD JNZ OUT OUT BAD"
        if k >= 10:
            choices += " YIELD"
            if k != 25:
                choices += " SLEEP"
        if k >= 25:
            choices += " SEND RECV"
        if k >= 28:
            choices += " OPEN SEEK WRITE READ CLOSE LOAD STORE"
        programs = []
        for p in range(n):
            code = [["SET", size(-300, 300)]]
            for _ in range(size(1, 9)):
                name = pick(choices.split())
                arg = (size(1, 5) if name == "SLEEP" else size(0, 15) if name in ("LOAD", "STORE")
                       else size(0, 3) if name in ("OPEN", "SEEK") else size(-1, 7) if name == "JNZ"
                       else size(-300, 300) if name in ("SET", "ADD") else 0)
                code.append([name, arg])
            code.append(["EXIT", 0])
            programs.append(code)
        if k == 1:
            return [programs[0], size(-2, len(programs[0])+1)]
        if k == 3:
            return [size(0, 31), a, pick(programs[0])]
        if k == 5:
            return [limit, programs[0]]
        if k in (10, 25):
            return [q, limit, programs]
        return [q, frames, limit, programs]
    if k == 2:
        return [a, pick(["SET", "ADD"]), value]
    if k == 4:
        return [r.randrange(40), pid, a, pick(["OUT", "EXIT", "BAD", "FAIL"])]
    if k == 6:
        return [[size(-1, 31) for _ in range(n)]]
    if k == 7:
        return [r.randrange(40), readers, [size(0, 40) if i not in readers else -1 for i in range(n)]]
    if k == 8:
        return [q, size(1, q), rest, pid, pick(["RUN", "RUN", "YIELD", "EXIT", "SLEEP", "RECV"])]
    if k == 9:
        return [n, trace]
    if k == 11:
        return [size(-512, 511) if r.random() < .35 else size(0, 15)]
    if k in (12, 13, 14, 15, 26):
        tables = [[-1] * 4 for _ in range(n)]
        for v, frame in zip(r.sample(range(n*4), size(0, min(n*4, frames))), r.sample(range(frames), frames)):
            tables[v//4][v%4] = frame
        ram = [r.randrange(256) for _ in range(frames*4)]
        if k == 12:
            return [tables[pid], x]
        if k == 13:
            return [frames, tables, pid, r.randrange(4)]
        if k == 14:
            return [tables, ram, pid, a, pick(["LOAD", "STORE"]), x]
        if k == 15:
            return [tables, ram, pid]
        if r.random() < .75:
            tables[pid][r.randrange(4)] = size(-2, frames+1)
        return [frames, tables, states]
    if k == 16:
        return [files, fd, pick(["OPEN", "SEEK", "CLOSE"]), x]
    if k in (17, 18):
        return [data, size(0, count)] + ([a] if k == 18 else [])
    if k == 19:
        return [files, fd, a, op, x]
    if k in (20, 27):
        ops = "OPEN OPEN SEEK WRITE READ CLOSE"
        if k == 27:
            ops += " LOAD STORE EXIT"
        calls = [[pid, "OPEN", 0, a]]
        for _ in range(size(1, 16)):
            cmd = pick(ops.split())
            calls.append([r.randrange(n), cmd, size(0, 16 if cmd in ("LOAD", "STORE") else 3), r.randrange(256)])
        return ([n] if k == 20 else [n, frames]) + [calls]
    if k == 21:
        return [pipe, a, io]
    if k == 22:
        return [readers, writers, io]
    if k == 23:
        return [pipe, readers, writers, pid, size(0, 31), a, io]
    if k == 24:
        return [states, size(0, limit), limit]
    return [states, trace]


LIVE = {"RUN", "SLEEP", "RECV", "SEND"}


def reason(states, ticks, limit):
    active = set(states) & LIVE
    if not active:
        return "DONE"
    if active <= {"RECV", "SEND"}:
        return "DEADLOCK"
    return "GO" if ticks < limit else "LIMIT"


def disk(files, fd, a, op, x):
    if op == "OPEN" and x in range(3):
        return ["RUN", [x, 0], a]
    if fd is not None:
        f, j = fd
        row = files[f]
        if op == "CLOSE":
            return ["RUN", None, a]
        if op == "SEEK" and 0 <= x <= len(row):
            return ["RUN", [f, x], a]
        if op == "READ":
            return ["RUN", [f, min(j+1, len(row))], (row + [0])[j]]
        if op == "WRITE" and j < 8:
            files[f] = row[:j] + [a] + row[j+1:]
            return ["RUN", [f, j+1], a]
    return ["IO", fd, a]


def alloc(m, tables, p, v):
    free = set(range(m)).difference(*tables)
    if tables[p][v] == -1 and free:
        tables[p][v] = min(free)
    return tables[p][v]


def memory(tables, ram, p, a, op, x):
    if x not in range(16):
        return "ADDR", a
    v = x >> 2
    fresh = tables[p][v] < 0
    f = alloc(len(ram)//4, tables, p, v)
    if f < 0:
        return "FULL", a
    if fresh:
        for i in range(4):
            ram[f*4+i] = 0
    i = (f << 2) | (x & 3)
    if op == "STORE":
        ram[i] = a
    return "RUN", ram[i]


def clear(tables, ram, p):
    ram[:] = [0 if i//4 in tables[p] else a for i, a in enumerate(ram)]
    tables[p] = [-1]*4


def progress(states, trace):
    jobs = []
    for p, s in enumerate(states):
        times = [i for i, x in enumerate(trace) if x == p]
        jobs.append([s, len(times), min(times, default=-1), max(times, default=-1)])
    changes = sum(a != b and min(a, b) >= 0 for a, b in zip(trace, trace[1:]))
    return [trace.count(-1), changes, jobs]


def model(k, args):
    # Keep the current owner separate from the waiting FIFO.
    if k == 5:
        limit, code = args
        programs, q, m = [code], 1, 1
    elif k in (10, 25):
        q, limit, programs = args
        m = 1
    else:
        q, m, limit, programs = args
    n = len(programs)
    ready = list(range(n))
    pcs, acc, alarms = [0]*n, [0]*n, [-1]*n
    states, fds = ["RUN"]*n, [None]*n
    files, pipe = [[], [], []], []
    readers, writers, trace, events = [], [], [], []
    tables, ram = [[-1]*4 for _ in range(n)], [0]*(4*m)
    owner = None
    left = q
    for t in range(limit):
        if reason(states, t, limit) != "GO":
            break
        if owner is None and ready:
            owner = ready.pop(0)
        rotate = False
        p = owner
        trace.append(-1 if p is None else p)
        if p is not None:
            code, i, a = programs[p], pcs[p], acc[p]
            op, x = code[i] if i in range(len(code)) else ("BAD", 0)
            pcs[p] += 1
            left -= 1
            if op == "SET":
                acc[p] = x & 255
            elif op == "ADD":
                acc[p] = (a+x) & 255
            elif op == "JNZ":
                if a:
                    pcs[p] = x
            elif op == "OUT":
                events.append([t, p, a])
            elif op == "YIELD":
                rotate = True
            elif op == "SLEEP":
                states[p] = op
                alarms[p] = t+1+x
            elif op in ("SEND", "RECV"):
                send = op == "SEND"
                if len(pipe) == (2 if send else 0):
                    pcs[p] = i
                    states[p] = op
                    (writers if send else readers).append(p)
                else:
                    if send:
                        pipe.append(a)
                    else:
                        acc[p] = pipe.pop(0)
                    wait = readers if send else writers
                    if wait:
                        w = wait.pop(0)
                        ready.append(w)
                        states[w] = "RUN"
            elif op in ("LOAD", "STORE"):
                states[p], acc[p] = memory(tables, ram, p, a, op, x)
            elif op in ("OPEN", "CLOSE", "SEEK", "WRITE", "READ"):
                states[p], fds[p], acc[p] = disk(files, fds[p], a, op, x)
            else:
                states[p] = "EXIT" if op == "EXIT" else "FAULT"
            if states[p] not in LIVE:
                clear(tables, ram, p)
                fds[p] = None
        for w, due in enumerate(alarms):
            if due == t+1:
                alarms[w] = -1
                ready.append(w)
                states[w] = "RUN"
        if p is not None and (rotate or left == 0 or states[p] != "RUN"):
            if states[p] == "RUN":
                ready.append(p)
            owner = None
            left = q
    why = reason(states, len(trace), limit)
    if k == 5:
        return ["LIMIT" if why == "LIMIT" else states[0], len(trace), acc[0], events]
    if k == 10:
        return [trace, events]
    if k == 25:
        return [why, trace, events, pipe]
    if k == 28:
        if owner is not None:
            ready.insert(0, owner)
        return [states, list(map(list, zip(pcs, acc))), ready, alarms, left, trace, events,
                tables, ram, files, fds, pipe]
    return [why, events, progress(states, trace), files, pipe, len(set(range(m)).difference(*tables))]


def expected(k, args):
    if k in (5, 10, 25, 28, 30):
        return model(k, args)
    if k == 1:
        code, pc = args
        return dict(enumerate(code)).get(pc, ["FAULT", 0])
    if k == 2:
        a, op, x = args
        return (x + a * (op == "ADD")) & 255
    if k == 3:
        pc, a, (op, x) = args
        if op in ("SET", "ADD", "JNZ"):
            return [x if op == "JNZ" and a else pc+1, a if op == "JNZ" else expected(2, [a,op,x]), "RUN", 0]
        return [pc+1, a, op, x]
    if k == 4:
        t, p, a, op = args
        return {"OUT": ["RUN", [[t,p,a]]], "EXIT": ["EXIT", []]}.get(op, ["FAULT", []])
    if k == 6:
        entries, = args
        return [[[v, 0] for v in entries], [p for p, v in enumerate(entries) if v != -1]]
    if k == 7:
        now, ready, timers = args
        due = [p for p, v in enumerate(timers) if v in range(now+1)]
        return [ready+due, [-1 if p in due else v for p, v in enumerate(timers)]]
    if k == 8:
        q, left, rest, p, action = args
        keep = action == "RUN" and left > 1
        return [([p] if keep else [])+rest+([p] if not keep and action in ("RUN","YIELD") else []), left-1 if keep else q]
    if k == 9:
        return [row[1:] for row in progress(["RUN"]*args[0], args[1])[2]]
    if k == 11:
        x, = args
        return [x >> 2, x & 3] if x in range(16) else None
    if k == 12:
        table, x = args
        if x not in range(16):
            return "ADDR"
        return table[x >> 2]*4 + (x & 3) if table[x >> 2] >= 0 else "MISS"
    if k == 13:
        return alloc(*args)
    if k == 14:
        s, a = memory(*args)
        return [s, a, args[0], args[1]]
    if k == 15:
        clear(*args)
        return args[:2]
    if k in (16, 19):
        files, fd = args[:2]
        s, fd, a = disk(files, fd, 0, *args[2:]) if k == 16 else disk(*args)
        return [s, fd] if k == 16 else [s, files, fd, a]
    if k in (17, 18):
        row, j = args[:2]
        files = [row]
        s, fd, a = disk(files, [0,j], 0 if k==17 else args[2], "READ" if k==17 else "WRITE", 0)
        return [a, fd[1]] if k==17 else [s,files[0],fd[1]]
    if k in (20, 27):
        n, calls = args[0], args[-1]
        fds, files, log = [None]*n, [[], [], []], []
        tables = [[-1]*4 for _ in range(n)]
        ram = [0]*4*(args[1] if k==27 else 1)
        gone = set()
        for p, op, x, a in calls:
            if p in gone:
                s = "GONE"
            elif op in ("LOAD","STORE"):
                s, a = memory(tables, ram, p, a, op, x)
            elif op == "EXIT":
                s = op
            else:
                s, fds[p], a = disk(files, fds[p], a, op, x)
            if k == 27 and s != "RUN":
                gone.add(p)
                clear(tables, ram, p)
                fds[p] = None
            log.append([s,a])
        return [files,fds,log] if k==20 else [log,files,tables,ram,fds]
    if k == 21:
        pipe, a, op = args
        if op == "SEND" and len(pipe)<2:
            return ["RUN",pipe+[a],a]
        if op == "RECV" and pipe:
            return ["RUN",pipe[1:],pipe[0]]
        return [op,pipe,a]
    if k == 22:
        r, w, op = args
        return [(r+[-1])[0],r[1:],w] if op=="SEND" else [(w+[-1])[0],r,w[1:]]
    if k == 23:
        pipe,r,w,p,pc,a,op = args
        s,pipe,a = expected(21,[pipe,a,op])
        if s=="RUN":
            who,r,w=expected(22,[r,w,op])
            return [s,pc+1,a,pipe,r,w,who]
        return [s,pc,a,pipe,r+([p] if op=="RECV" else []),w+([p] if op=="SEND" else []),-1]
    if k == 24:
        return reason(*args)
    if k == 26:
        frames,tables,states=args
        used=[]
        for i,x in enumerate(sum(tables,[])):
            if x==-1:
                continue
            p,v=divmod(i,4)
            problem="RANGE" if x not in range(frames) else "LEAK" if states[p] not in LIVE else "ALIAS" if x in used else ""
            if problem:
                return [problem,p,v]
            used.append(x)
        return ["OK",frames-len(used)]
    return progress(*args)


def generate(lesson, seed):
    if type(lesson) is not int or not 1 <= lesson <= 30:
        raise ValueError("Choose a lesson from 1 to 30.")
    rng = random.Random(seed)
    while True:
        args = draw(lesson, rng)
        text = compact(args)
        if text != SAMPLES[lesson-1]:
            return text, compact(expected(lesson, args))

SAMPLES = [
    '[[["SET",11],["ADD",4],["OUT",0]],1]',
    '[2,"ADD",-5]',
    '[4,9,["JNZ",1]]',
    '[6,2,0,"OUT"]',
    '[5,[["SET",2],["OUT",0],["ADD",-1],["JNZ",1],["EXIT",0]]]',
    '[[5,-1,0]]',
    '[7,[2],[7,6,-1,8]]',
    '[3,2,[0,3],1,"YIELD"]',
    '[3,[1,-1,0,1,1]]',
    '[1,9,[[["SLEEP",1],["OUT",0],["EXIT",0]],[["SET",5],["OUT",0],["EXIT",0]]]]',
    '[11]',
    '[[4,-1,0,1],10]',
    '[4,[[2,-1,-1,-1],[0,-1,-1,3]],0,1]',
    '[[[-1,-1,-1,-1]],[3,1,4,1],0,27,"STORE",13]',
    '[[[1,-1,-1,-1],[0,2,-1,-1]],[1,2,3,4,5,6,7,8,9,10,11,12],1]',
    '[[[],[20,21],[]],[1,0],"SEEK",2]',
    '[[29,0,17],1]',
    '[[1,2,3,4,5,6,7,8],7,0]',
    '[[[1],[],[4,8]],[2,1],99,"READ",0]',
    '[2,[[0,"OPEN",1,0],[1,"OPEN",1,0],[0,"WRITE",0,70],[1,"READ",0,0]]]',
    '[[0,18],77,"RECV"]',
    '[[3,0],[1],"SEND"]',
    '[[],[1],[],0,6,82,"RECV"]',
    '[["EXIT","RECV","FAULT"],6,6]',
    '[2,12,[[["RECV",0],["OUT",0],["EXIT",0]],[["SET",6],["SEND",0],["EXIT",0]]]]',
    '[3,[[0,-1,1,-1],[-1,0,4,-1]],["SLEEP","RUN"]]',
    '[2,1,[[0,"STORE",3,88],[0,"READ",0,7],[1,"LOAD",3,45],[0,"OPEN",1,9]]]',
    '[2,1,5,[[["SET",7],["STORE",3],["SLEEP",1],["LOAD",3],["OUT",0],["EXIT",0]]]]',
    '[["EXIT","SLEEP","RUN"],[0,1,-1,0,0]]',
    '[1,2,20,[[["RECV",0],["OUT",0],["EXIT",0]],[["SET",9],["SEND",0],["EXIT",0]]]]',
]
