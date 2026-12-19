CREATE TABLE exchange_group (
    id                uuid         PRIMARY KEY,
    name              varchar(60)  NOT NULL,
    join_code         varchar(6)   NOT NULL UNIQUE,
    budget_inr        integer      NOT NULL CHECK (budget_inr BETWEEN 100 AND 10000),
    exchange_date     date         NOT NULL,
    status            varchar(10)  NOT NULL CHECK (status IN ('OPEN', 'DRAWING', 'DRAWN', 'FAILED')),
    failure_reason    varchar(200),
    owner_sub         varchar(64)  NOT NULL,
    created_at        timestamptz  NOT NULL,
    draw_requested_at timestamptz
);
CREATE INDEX idx_group_drawing ON exchange_group (draw_requested_at) WHERE status = 'DRAWING';

CREATE TABLE member (
    id           uuid         PRIMARY KEY,
    group_id     uuid         NOT NULL REFERENCES exchange_group (id) ON DELETE CASCADE,
    user_sub     varchar(64)  NOT NULL,
    display_name varchar(40)  NOT NULL,
    wishlist     varchar(500) NOT NULL DEFAULT '',
    joined_at    timestamptz  NOT NULL,
    UNIQUE (group_id, user_sub)
);
CREATE INDEX idx_member_user ON member (user_sub);

CREATE TABLE assignment (
    id                 uuid PRIMARY KEY,
    group_id           uuid NOT NULL REFERENCES exchange_group (id) ON DELETE CASCADE,
    giver_member_id    uuid NOT NULL UNIQUE REFERENCES member (id),
    receiver_member_id uuid NOT NULL UNIQUE REFERENCES member (id),
    CHECK (giver_member_id <> receiver_member_id)
);
CREATE INDEX idx_assignment_group ON assignment (group_id);
