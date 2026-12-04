#!/usr/bin/env python3
"""Generate distinct uniforms for the four members of the agency."""
from pixel_art import C
import draw_workers as w

base = C.copy()
profiles = {
    'devon': {'hair': (72, 54, 43), 'hairD': (48, 34, 29), 'hairL': (100, 74, 52), 'hairH': (135, 101, 69), 'shirt': (214, 221, 216), 'shirtS': (163, 183, 174), 'tie': (55, 96, 90), 'tieD': (33, 68, 61), 'tieL': (95, 137, 121)},
    'ursula': {'hair': (185, 153, 85), 'hairD': (120, 93, 52), 'hairL': (215, 183, 116), 'hairH': (236, 212, 158), 'shirt': (230, 215, 187), 'shirtS': (191, 170, 140), 'tie': (136, 55, 54), 'tieD': (95, 35, 38), 'tieL': (171, 83, 74)},
    'karen': {'hair': (106, 65, 42), 'hairD': (65, 39, 27), 'hairL': (145, 94, 60), 'hairH': (177, 123, 80), 'shirt': (189, 203, 195), 'shirtS': (141, 166, 152), 'tie': (82, 88, 122), 'tieD': (49, 56, 85), 'tieL': (120, 127, 154)},
    'gregoire': {'hair': (49, 44, 43), 'hairD': (33, 29, 28), 'hairL': (75, 67, 63), 'hairH': (105, 96, 85), 'shirt': (224, 211, 200), 'shirtS': (181, 163, 150), 'tie': (164, 103, 53), 'tieD': (117, 68, 38), 'tieL': (192, 139, 77)},
}
poses = {
    'stand_front': lambda: w.worker_front(0), 'walk_front': lambda: w.worker_front(1),
    'stand_back': lambda: w.worker_back(0), 'walk_back': lambda: w.worker_back(1),
    'stand_side': lambda: w.worker_side(0), 'walk_side_a': lambda: w.worker_side(1),
    'walk_side_b': lambda: w.worker_side(2), 'documents': w.worker_documents,
    'coffee': w.worker_coffee, 'briefcase': w.worker_briefcase, 'sit_naked': w.worker_sit,
    'upper_back': w.worker_upper_back, 'upper_front': w.worker_upper_front,
}
def vintage(g, name, pose):
    """Draw a restrained 1950s head in the same pixel language as Hubert."""
    female = name in ('ursula', 'karen')
    upper_front = pose == 'upper_front'
    back = 'back' in pose
    side = 'side' in pose or pose in ('briefcase', 'sit_naked')
    offset = -3 if upper_front else 0
    # Replace the source head completely; leave clothing and held objects intact.
    for y in range(0, 18 if not upper_front else 15):
        for x in range(g.w): g.px[x, y] = (0, 0, 0, 0)
    def rect(x1,y1,x2,y2,c): g.rect(x1, y1+offset, x2, y2+offset, c)
    def line(x1,x2,y,c): g.hline(x1,x2,y+offset,c)
    # Compact, rounded coiffure, rather than a pointed fringe.
    rect(7,2,19,7,C['hair']); rect(5,4,21,8,C['hair'])
    line(8,15,3,C['hairL']); line(16,19,4,C['hairD'])
    if back:
        rect(5,7,21,14,C['hair']); rect(7,13,19,16 if female else 14,C['hair'])
        line(7,19,15 if female else 13,C['hairD'])
        if female:
            rect(4,9,6,16,C['hair']); rect(19,9,21,16,C['hair'])
            line(5,8,16,C['hairD']); line(18,21,16,C['hairD'])
    elif side:
        rect(7,8,17,14,C['skin']); rect(8,15,15,16,C['skin'])
        rect(6,11,7,12,C['skin']); rect(15,9,17,12,C['skinS'])
        line(8,10,10,C['hairD']); rect(9,11,10,12,C['eye'])
        rect(7,13,8,13,C['skinS']); line(9,11,15,C['skinS'])
        rect(17,7,21,14 if not female else 16,C['hair'])
        if female: rect(16,14,21,17,C['hair']); line(17,20,16,C['hairD'])
    else:
        rect(7,8,18,14,C['skin']); rect(8,15,17,16,C['skin'])
        rect(5,10,6,12,C['skin']); rect(19,10,20,12,C['skin'])
        line(8,10,10,C['hairD']); line(15,17,10,C['hairD'])
        rect(9,11,10,12,C['eye']); rect(15,11,16,12,C['eye'])
        rect(12,12,13,14,C['skinS']); line(11,14,15,C['skinS'])
        rect(5,7,7,10 if not female else 16,C['hair'])
        rect(18,7,20,10 if not female else 16,C['hair'])
        if female:
            line(5,7,16,C['hairD']); line(18,20,16,C['hairD'])
            g.set(11,16+offset,C['redD']); g.set(12,16+offset,C['redD'])
    if female and not pose.startswith('upper'):
        if pose not in ('documents', 'coffee', 'briefcase', 'sit_naked'):
            g.rect(7,22,18,29,C['shirt']); g.hline(7,18,28,C['shirtS'])
        if pose != 'sit_naked':
            g.rect(7,30,18,35,C['pants']); g.hline(7,18,35,C['pantsD'])
            g.rect(8,36,10,38,C['skinS']); g.rect(15,36,17,38,C['skinS'])
    w.autoline(g)
    return g

for name, palette in profiles.items():
    C.clear(); C.update(base); C.update(palette)
    for pose, make in poses.items():
        vintage(make(), name, pose).save(f'{name}_{pose}.png')
C.clear(); C.update(base)
