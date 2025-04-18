SET datestyle = "ISO, DMY";

-- Drop existing tables if they exist
DROP TABLE IF EXISTS coins;
DROP TABLE IF EXISTS tiers;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS profiles;
DROP TABLE IF EXISTS stakes;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS stats_daily;
DROP TABLE IF EXISTS adminlog;
DROP TABLE IF EXISTS logs;
DROP TABLE IF EXISTS transfers;

CREATE TABLE logs (
    id SERIAL PRIMARY KEY,
    dt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    kind INTEGER DEFAULT 0,
    amount FLOAT DEFAULT 0.0,
    user_id INTEGER,
    coin_id INTEGER,
    stake_id INTEGER,
    msg TEXT
);


CREATE TABLE coins (
    id SERIAL PRIMARY KEY,
    valid BOOLEAN DEFAULT TRUE,
    abbr VARCHAR(8),
    name VARCHAR(16),
    bchain VARCHAR(8),
    min_amount FLOAT DEFAULT 0.0
);

INSERT INTO coins
    (abbr, name, bchain, min_amount)
VALUES
    ('CHANGE', 'Change','ETH', 1),
    ('HYDRA', 'Hydra','ETH', 1),
    ('ETH', 'Ethereum','ETH', 0.05),
    ('USDC', 'USDC', 'ETH', 0.1);

-- Create the profiles table
CREATE TABLE profiles (
    id SERIAL PRIMARY KEY,
    valid BOOLEAN DEFAULT false,
    is_fixed BOOLEAN,
    coin_id INTEGER,
    apr FLOAT DEFAULT 0.0, -- Rewards in %
    min_amount FLOAT DEFAULT 0.0,
    redemption INTEGER DEFAULT 0, -- period in days for money back
    maturity INTEGER DEFAULT 1 NOT NULL, -- for fixed - interval in DAYS to auto unstake
    penalty FLOAT DEFAULT 0.0, -- for fixed - the cost client will pay in percent if unstake before the end
    modified TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO profiles
    (coin_id, is_fixed, apr)
VALUES
    (1, false, 0.05),
    (2, false, 0.01),
    (3, false, 0.02),
    (4, false, 0.03);


-- Create the users table
CREATE TABLE users (
    id INTEGER,
    id_ext VARCHAR(9),
    valid BOOLEAN DEFAULT TRUE,
    tier INTEGER DEFAULT 1,
    email VARCHAR(321)
);

CREATE TABLE admins (
    id SERIAL PRIMARY KEY,
    nick VARCHAR(16),
    pwd VARCHAR(64),
    UNIQUE(nick)
);

-- user tiers
CREATE TABLE tiers (
    id SERIAL PRIMARY KEY,
    treshold FLOAT DEFAULT 0.0, -- in CHANGES
    perc_cashback FLOAT DEFAULT 0.0,
    perc_apr FLOAT DEFAULT 0.0
);

-- Create the stakes table
CREATE TABLE stakes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER DEFAULT NULL,
    profile_id INTEGER DEFAULT NULL,
    amount FLOAT DEFAULT 0,
    pre_amount FLOAT DEFAULT 0,
    date_start TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    date_mat TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    active BOOLEAN DEFAULT TRUE,
    reward_all FLOAT DEFAULT 0,
    reward_last FLOAT DEFAULT 0,
    fee_all FLOAT DEFAULT 0,
    fee_last FLOAT DEFAULT 0
);

-- Create the transactions table
CREATE TABLE transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER,
    stake_id INTEGER,
    kind INTEGER, -- 0:stake, 1:unstake, 2:reward, 3:penalty
    amount FLOAT,
    dt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    dt_end TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payed BOOLEAN DEFAULT false,
    transfer_id INTEGER DEFAULT 0
);

--- Manage wallet transfers to 3th party
CREATE TABLE transfers (
    id SERIAL PRIMARY KEY,
    coin_id INTEGER,
    user_src INTEGER,
    user_dst INTEGER,
    dt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    dt_end TIMESTAMP DEFAULT  CURRENT_TIMESTAMP,
    finished BOOLEAN DEFAULT false,
    result INTEGER,
    id_ext CHAR(8),
    id_trans INTEGER DEFAULT 0
);

CREATE TABLE stats_daily (
    id SERIAL PRIMARY KEY,
    user_id  INTEGER,
    profile_id  INTEGER,
    staking FLOAT DEFAULT 0,
    dt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE adminlog (
    id SERIAL PRIMARY KEY,
    admin_id INTEGER,
    dt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    about TEXT
);

------------------------------- TRIGGERS ------------------------------------------------
----------------------------------------------------- Stats table
--------------------------------------------------- Modified field in profiles table
CREATE OR REPLACE FUNCTION trigger_update_modified()
RETURNS TRIGGER AS $trigger_update_modified_ss$
BEGIN
    NEW.modified = NOW();
    RETURN NEW;
END;
$trigger_update_modified_ss$ LANGUAGE plpgsql;

CREATE TRIGGER set_timestamp
BEFORE UPDATE ON profiles
FOR EACH ROW
EXECUTE PROCEDURE trigger_update_modified();