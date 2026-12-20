-- A group can have several organisers, so the role lives on the member. owner_sub stays as "who created it".
ALTER TABLE member ADD COLUMN organiser boolean NOT NULL DEFAULT false;
UPDATE member m SET organiser = true
FROM exchange_group g
WHERE g.id = m.group_id AND g.owner_sub = m.user_sub;
