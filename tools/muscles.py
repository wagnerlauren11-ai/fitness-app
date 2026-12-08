# Draws the muscle pictures in images/muscles (Terracotta style, F = front, B = back).
# Usage:  python3 tools/muscles.py images/muscles
# To add a picture: add a name and its highlighted regions to GROUPS below, then run it.
# Regions: front f:pecs f:delts f:biceps f:abs f:adductors f:abductors f:pelvicfloor f:quads f:heart
#          back  b:traps b:lats b:lowerback b:triceps b:reardelts b:glutes b:hamstrings b:calves
import sys, os
out=sys.argv[1]
BODY="#F3E4DA"; LINE="#C9A592"; IDLE="#E9D3C5"; HOT="#C97F5A"; HOTL="#8A4A2E"
def body(cx):
    s=[]
    s.append(f'<circle cx="{cx}" cy="20" r="11"/>')
    s.append(f'<rect x="{cx-4}" y="29" width="8" height="9"/>')
    s.append(f'<path d="M{cx-23},38 Q{cx},34 {cx+23},38 L{cx+21},74 Q{cx+18},92 {cx+20},108 L{cx-20},108 Q{cx-18},92 {cx-21},74 Z"/>')
    for sx in (-1,1):
        x=cx+sx*28
        s.append(f'<rect x="{x-5}" y="38" width="10" height="42" rx="5"/>')
        s.append(f'<rect x="{x-4.5+sx*1}" y="78" width="9" height="36" rx="4.5"/>')
        lx=cx+sx*10.5
        s.append(f'<rect x="{lx-9.5}" y="104" width="19" height="58" rx="8"/>')
        s.append(f'<rect x="{lx-7}" y="158" width="14" height="50" rx="6"/>')
    return f'<g fill="{BODY}" stroke="{LINE}" stroke-width="1">'+"".join(s)+'</g>'
def front(cx):
    R={}
    R["pecs"]=[f'<ellipse cx="{cx+sx*10}" cy="50" rx="10" ry="7"/>' for sx in (-1,1)]
    R["delts"]=[f'<circle cx="{cx+sx*25}" cy="43" r="7"/>' for sx in (-1,1)]
    R["biceps"]=[f'<ellipse cx="{cx+sx*28}" cy="62" rx="4" ry="12"/>' for sx in (-1,1)]
    R["abs"]=[f'<rect x="{cx-8}" y="60" width="16" height="42" rx="5"/>']+[f'<ellipse cx="{cx+sx*15}" cy="82" rx="3.5" ry="14"/>' for sx in (-1,1)]
    R["adductors"]=[f'<ellipse cx="{cx+sx*4.5}" cy="124" rx="3.5" ry="13"/>' for sx in (-1,1)]
    R["abductors"]=[f'<ellipse cx="{cx+sx*18}" cy="126" rx="3" ry="15"/>' for sx in (-1,1)]
    R["pelvicfloor"]=[f'<path d="M{cx-13},99 Q{cx},116 {cx+13},99 Q{cx},107 {cx-13},99 Z"/>']
    R["quads"]=[f'<ellipse cx="{cx+sx*11}" cy="130" rx="5.5" ry="17"/>' for sx in (-1,1)]
    R["heart"]=[f'<path d="M{cx+7},55 c-3,-5 -10,-3 -8,3 c1,3 5,6 8,8 c3,-2 7,-5 8,-8 c2,-6 -5,-8 -8,-3 z"/>']
    return R
def back(cx):
    R={}
    R["traps"]=[f'<path d="M{cx},36 L{cx+14},42 L{cx+8},62 L{cx},72 L{cx-8},62 L{cx-14},42 Z"/>']
    R["lats"]=[f'<path d="M{cx+sx*9},52 L{cx+sx*21},46 L{cx+sx*19},78 L{cx+sx*8},88 Z"/>' for sx in (-1,1)]
    R["lowerback"]=[f'<rect x="{cx-8}" y="84" width="16" height="20" rx="4"/>']
    R["triceps"]=[f'<ellipse cx="{cx+sx*28}" cy="62" rx="4" ry="12"/>' for sx in (-1,1)]
    R["reardelts"]=[f'<circle cx="{cx+sx*25}" cy="43" r="7"/>' for sx in (-1,1)]
    R["glutes"]=[f'<ellipse cx="{cx+sx*9}" cy="113" rx="9.5" ry="9"/>' for sx in (-1,1)]
    R["hamstrings"]=[f'<ellipse cx="{cx+sx*10.5}" cy="140" rx="6.5" ry="16"/>' for sx in (-1,1)]
    R["calves"]=[f'<ellipse cx="{cx+sx*10.5}" cy="178" rx="5.5" ry="13"/>' for sx in (-1,1)]
    return R
F=front(50); B=back(150)
GROUPS={
 "triceps":["b:triceps"],"pecs":["f:pecs"],"shoulders":["f:delts","b:reardelts"],"biceps":["f:biceps"],
 "lats":["b:lats"],"upper-middle-back":["b:traps"],"lower-back":["b:lowerback"],
 "inner-thighs":["f:adductors"],"outer-thighs":["f:abductors"],"glutes":["b:glutes"],"calves":["b:calves"],
 "back-of-legs":["b:hamstrings","b:calves"],"hamstrings":["b:hamstrings"],"core":["f:abs"],"cardio":["f:heart"],
 "pelvic-floor":["f:pelvicfloor"],"deep-core":["f:abs","f:pelvicfloor"],"hips-legs":["f:quads","b:glutes"],"back-core":["f:abs","b:lowerback"]}
def svg(hot):
    sides=[x for x in ("f","b") if any(h.startswith(x+":") for h in hot)]
    W=100*len(sides)
    p=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} 216" width="{W}" height="216">']
    for i,side in enumerate(sides):
        R=front(50) if side=="f" else back(50)
        p.append(f'<g transform="translate({i*100},0)">'+body(50))
        for k,shapes in R.items():
            on=f"{side}:{k}" in hot
            if k in ("heart","pelvicfloor","quads") and not on: continue
            p.append(f'<g fill="{HOT if on else IDLE}" stroke="{HOTL if on else LINE}" stroke-width="{1 if on else 0.6}">'+"".join(shapes)+'</g>')
        p.append(f'<circle cx="12" cy="14" r="10" fill="{HOT}"/><text x="12" y="18.5" font-size="12" font-weight="bold" text-anchor="middle" fill="#FFFFFF" font-family="sans-serif">{side.upper()}</text></g>')
    p.append('</svg>')
    return "".join(p)
for name,hot in GROUPS.items():
    open(os.path.join(out,name+".svg"),"w").write(svg(set(hot)))
print(len(GROUPS))
