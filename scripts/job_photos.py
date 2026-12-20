"""Merge local project photos without exposing them in the shared illustration catalog."""
import json
import re


def apply_photos(root, manifest):
    filename = root / 'content' / 'page-job-photos.json'
    if not filename.exists():
        return
    used = set()
    for page, photos in json.loads(filename.read_text(encoding='utf-8')).items():
        entry = manifest[page]
        slots = {image['slot']: image for image in entry['images']}
        prefix = 'assets/images/project-photos/work-stills/' + page[:-5] + '/'
        for photo in photos:
            slot, src = photo['slot'], photo['src']
            if (slot in (1, entry.get('hero_slot')) or slot not in slots
                    or slots[slot].get('job_photo') or not photo.get('job_photo')
                    or not src.startswith(prefix) or not re.fullmatch(r'[a-z0-9-]+\.jpg', src[len(prefix):])
                    or not photo['caption'].strip() or not photo['alt'].strip() or src in used):
                raise ValueError(f'Invalid or repeated project photo on {page}, slot {slot}')
            used.add(src)
            slots[slot].update(photo)
