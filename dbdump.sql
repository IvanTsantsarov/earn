--
-- PostgreSQL database dump
--

-- Dumped from database version 14.13 (Ubuntu 14.13-0ubuntu0.22.04.1)
-- Dumped by pg_dump version 14.13 (Ubuntu 14.13-0ubuntu0.22.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: trigger_update_min_amount(); Type: FUNCTION; Schema: public; Owner: backend
--

CREATE FUNCTION public.trigger_update_min_amount() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Check if the new min_amount is greater than the new amount
    IF NEW.min_amount > NEW.amount THEN
        NEW.min_amount := NEW.amount; -- Set min_amount to amount
    END IF;

    RETURN NEW; -- Return the modified row
END;
$$;


ALTER FUNCTION public.trigger_update_min_amount() OWNER TO backend;

--
-- Name: trigger_update_modified(); Type: FUNCTION; Schema: public; Owner: backend
--

CREATE FUNCTION public.trigger_update_modified() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.modified = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.trigger_update_modified() OWNER TO backend;

--
-- Name: update_last_fee(); Type: FUNCTION; Schema: public; Owner: backend
--

CREATE FUNCTION public.update_last_fee() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Check if the new fees value is greater than the old one
    IF NEW.fees > OLD.fees THEN
        NEW.last_fee := NEW.fees - OLD.fees;
    END IF;

    RETURN NEW; -- Return the modified row
END;
$$;


ALTER FUNCTION public.update_last_fee() OWNER TO backend;

--
-- Name: update_last_reward(); Type: FUNCTION; Schema: public; Owner: backend
--

CREATE FUNCTION public.update_last_reward() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Check if the new rewards value is greater than the old one
    IF NEW.rewards > OLD.rewards THEN
        NEW.last_reward := NEW.rewards - OLD.rewards;
    END IF;

    RETURN NEW; -- Return the modified row
END;
$$;


ALTER FUNCTION public.update_last_reward() OWNER TO backend;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: admins; Type: TABLE; Schema: public; Owner: backend
--

CREATE TABLE public.admins (
    id integer NOT NULL,
    nick character varying(16),
    pwd character varying(32)
);


ALTER TABLE public.admins OWNER TO backend;

--
-- Name: admins_id_seq; Type: SEQUENCE; Schema: public; Owner: backend
--

CREATE SEQUENCE public.admins_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.admins_id_seq OWNER TO backend;

--
-- Name: admins_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: backend
--

ALTER SEQUENCE public.admins_id_seq OWNED BY public.admins.id;


--
-- Name: balances; Type: TABLE; Schema: public; Owner: backend
--

CREATE TABLE public.balances (
    id integer NOT NULL,
    user_id integer,
    coin_id integer,
    staking double precision DEFAULT 0,
    rewards double precision DEFAULT 0,
    fees double precision DEFAULT 0,
    all_rewards double precision DEFAULT 0,
    last_reward double precision DEFAULT 0,
    CONSTRAINT balances_all_rewards_check CHECK ((all_rewards >= (0.0)::double precision)),
    CONSTRAINT balances_fees_check CHECK ((fees >= (0.0)::double precision)),
    CONSTRAINT balances_last_reward_check CHECK ((last_reward >= (0.0)::double precision)),
    CONSTRAINT balances_rewards_check CHECK ((rewards >= (0.0)::double precision)),
    CONSTRAINT balances_staking_check CHECK ((staking >= (0.0)::double precision))
);


ALTER TABLE public.balances OWNER TO backend;

--
-- Name: balances_id_seq; Type: SEQUENCE; Schema: public; Owner: backend
--

CREATE SEQUENCE public.balances_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.balances_id_seq OWNER TO backend;

--
-- Name: balances_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: backend
--

ALTER SEQUENCE public.balances_id_seq OWNED BY public.balances.id;


--
-- Name: coins; Type: TABLE; Schema: public; Owner: backend
--

CREATE TABLE public.coins (
    id integer NOT NULL,
    valid boolean DEFAULT true,
    abbr character varying(8),
    name character varying(16),
    bchain character varying(8),
    min_amount double precision DEFAULT 0,
    wallet character varying(64) DEFAULT ''::character varying
);


ALTER TABLE public.coins OWNER TO backend;

--
-- Name: coins_id_seq; Type: SEQUENCE; Schema: public; Owner: backend
--

CREATE SEQUENCE public.coins_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.coins_id_seq OWNER TO backend;

--
-- Name: coins_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: backend
--

ALTER SEQUENCE public.coins_id_seq OWNED BY public.coins.id;


--
-- Name: pairs; Type: TABLE; Schema: public; Owner: backend
--

CREATE TABLE public.pairs (
    id integer NOT NULL,
    one integer,
    two integer,
    ratio double precision
);


ALTER TABLE public.pairs OWNER TO backend;

--
-- Name: pairs_id_seq; Type: SEQUENCE; Schema: public; Owner: backend
--

CREATE SEQUENCE public.pairs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.pairs_id_seq OWNER TO backend;

--
-- Name: pairs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: backend
--

ALTER SEQUENCE public.pairs_id_seq OWNED BY public.pairs.id;


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: backend
--

CREATE TABLE public.profiles (
    id integer NOT NULL,
    valid boolean DEFAULT false,
    is_fixed boolean,
    coin_id integer,
    apr double precision DEFAULT 0.0,
    min_amount double precision DEFAULT 0.0,
    redemption integer DEFAULT 0,
    maturity integer DEFAULT 1,
    penalty double precision DEFAULT 0.0,
    modified timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.profiles OWNER TO backend;

--
-- Name: profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: backend
--

CREATE SEQUENCE public.profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.profiles_id_seq OWNER TO backend;

--
-- Name: profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: backend
--

ALTER SEQUENCE public.profiles_id_seq OWNED BY public.profiles.id;


--
-- Name: stakes; Type: TABLE; Schema: public; Owner: backend
--

CREATE TABLE public.stakes (
    id integer NOT NULL,
    user_id integer,
    profile_id integer,
    amount double precision,
    date_start timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    date_mat timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    active boolean DEFAULT true,
    reward_all double precision DEFAULT 0,
    reward_last double precision DEFAULT 0,
    min_amount double precision DEFAULT 0
);


ALTER TABLE public.stakes OWNER TO backend;

--
-- Name: stakes_id_seq; Type: SEQUENCE; Schema: public; Owner: backend
--

CREATE SEQUENCE public.stakes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.stakes_id_seq OWNER TO backend;

--
-- Name: stakes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: backend
--

ALTER SEQUENCE public.stakes_id_seq OWNED BY public.stakes.id;


--
-- Name: stats; Type: TABLE; Schema: public; Owner: backend
--

CREATE TABLE public.stats (
    id integer NOT NULL,
    user_id integer,
    coin_id integer,
    staking double precision DEFAULT 0,
    rewards double precision DEFAULT 0,
    fees double precision DEFAULT 0,
    last_reward double precision DEFAULT 0,
    last_fee double precision DEFAULT 0
);


ALTER TABLE public.stats OWNER TO backend;

--
-- Name: stats_id_seq; Type: SEQUENCE; Schema: public; Owner: backend
--

CREATE SEQUENCE public.stats_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.stats_id_seq OWNER TO backend;

--
-- Name: stats_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: backend
--

ALTER SEQUENCE public.stats_id_seq OWNED BY public.stats.id;


--
-- Name: tiers; Type: TABLE; Schema: public; Owner: backend
--

CREATE TABLE public.tiers (
    id integer NOT NULL,
    treshold double precision DEFAULT 0.0,
    perc_cashback double precision DEFAULT 0.0,
    perc_apr double precision DEFAULT 0.0
);


ALTER TABLE public.tiers OWNER TO backend;

--
-- Name: tiers_id_seq; Type: SEQUENCE; Schema: public; Owner: backend
--

CREATE SEQUENCE public.tiers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.tiers_id_seq OWNER TO backend;

--
-- Name: tiers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: backend
--

ALTER SEQUENCE public.tiers_id_seq OWNED BY public.tiers.id;


--
-- Name: transactions; Type: TABLE; Schema: public; Owner: backend
--

CREATE TABLE public.transactions (
    id integer NOT NULL,
    user_id integer,
    stake_id integer,
    kind integer,
    amount double precision,
    dt timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    dt_end timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    payed boolean DEFAULT true
);


ALTER TABLE public.transactions OWNER TO backend;

--
-- Name: transactions_id_seq; Type: SEQUENCE; Schema: public; Owner: backend
--

CREATE SEQUENCE public.transactions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.transactions_id_seq OWNER TO backend;

--
-- Name: transactions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: backend
--

ALTER SEQUENCE public.transactions_id_seq OWNED BY public.transactions.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: backend
--

CREATE TABLE public.users (
    id integer,
    id_ext character varying(9),
    valid boolean DEFAULT true,
    tier integer DEFAULT 1,
    email character varying(321)
);


ALTER TABLE public.users OWNER TO backend;

--
-- Name: admins id; Type: DEFAULT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.admins ALTER COLUMN id SET DEFAULT nextval('public.admins_id_seq'::regclass);


--
-- Name: balances id; Type: DEFAULT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.balances ALTER COLUMN id SET DEFAULT nextval('public.balances_id_seq'::regclass);


--
-- Name: coins id; Type: DEFAULT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.coins ALTER COLUMN id SET DEFAULT nextval('public.coins_id_seq'::regclass);


--
-- Name: pairs id; Type: DEFAULT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.pairs ALTER COLUMN id SET DEFAULT nextval('public.pairs_id_seq'::regclass);


--
-- Name: profiles id; Type: DEFAULT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.profiles ALTER COLUMN id SET DEFAULT nextval('public.profiles_id_seq'::regclass);


--
-- Name: stakes id; Type: DEFAULT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.stakes ALTER COLUMN id SET DEFAULT nextval('public.stakes_id_seq'::regclass);


--
-- Name: stats id; Type: DEFAULT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.stats ALTER COLUMN id SET DEFAULT nextval('public.stats_id_seq'::regclass);


--
-- Name: tiers id; Type: DEFAULT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.tiers ALTER COLUMN id SET DEFAULT nextval('public.tiers_id_seq'::regclass);


--
-- Name: transactions id; Type: DEFAULT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.transactions ALTER COLUMN id SET DEFAULT nextval('public.transactions_id_seq'::regclass);


--
-- Data for Name: admins; Type: TABLE DATA; Schema: public; Owner: backend
--

COPY public.admins (id, nick, pwd) FROM stdin;
1	admin	0000
\.


--
-- Data for Name: balances; Type: TABLE DATA; Schema: public; Owner: backend
--

COPY public.balances (id, user_id, coin_id, staking, rewards, fees, all_rewards, last_reward) FROM stdin;
\.


--
-- Data for Name: coins; Type: TABLE DATA; Schema: public; Owner: backend
--

COPY public.coins (id, valid, abbr, name, bchain, min_amount, wallet) FROM stdin;
1	t	CHANGE	Change	ETH	1	
2	t	ETH	Ethereum	ETH	0.005	
3	t	BTC	Bitcoin	BTC	0.0004	
4	t	LTC	Litecoin	LTC	0.1	
5	t	ARB	Arbitrum	ARB	1	
6	t	BNB	Binance	BSC	0.01	
\.


--
-- Data for Name: pairs; Type: TABLE DATA; Schema: public; Owner: backend
--

COPY public.pairs (id, one, two, ratio) FROM stdin;
\.


--
-- Data for Name: profiles; Type: TABLE DATA; Schema: public; Owner: backend
--

COPY public.profiles (id, valid, is_fixed, coin_id, apr, min_amount, redemption, maturity, penalty, modified) FROM stdin;
1	f	f	0	0.06	0	0	1	0	2024-10-08 14:29:36.487126
2	f	f	1	0.05	0	0	1	0	2024-10-08 14:29:36.487126
3	f	f	2	0.01	0	0	1	0	2024-10-08 14:29:36.487126
4	f	f	3	0.02	0	0	1	0	2024-10-08 14:29:36.487126
5	f	f	4	0.03	0	0	1	0	2024-10-08 14:29:36.487126
6	f	f	5	0.04	0	0	1	0	2024-10-08 14:29:36.487126
7	t	t	3	2.2	0.001	1	8	1.2	2024-10-08 14:31:15.153588
8	t	t	1	4.5	100	1	6	2.6	2024-10-08 14:33:05.336681
9	t	t	1	10.5	100	1	8	3.2	2024-10-08 14:33:27.091174
\.


--
-- Data for Name: stakes; Type: TABLE DATA; Schema: public; Owner: backend
--

COPY public.stakes (id, user_id, profile_id, amount, date_start, date_mat, active, reward_all, reward_last, min_amount) FROM stdin;
\.


--
-- Data for Name: stats; Type: TABLE DATA; Schema: public; Owner: backend
--

COPY public.stats (id, user_id, coin_id, staking, rewards, fees, last_reward, last_fee) FROM stdin;
\.


--
-- Data for Name: tiers; Type: TABLE DATA; Schema: public; Owner: backend
--

COPY public.tiers (id, treshold, perc_cashback, perc_apr) FROM stdin;
\.


--
-- Data for Name: transactions; Type: TABLE DATA; Schema: public; Owner: backend
--

COPY public.transactions (id, user_id, stake_id, kind, amount, dt, dt_end, payed) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: backend
--

COPY public.users (id, id_ext, valid, tier, email) FROM stdin;
\.


--
-- Name: admins_id_seq; Type: SEQUENCE SET; Schema: public; Owner: backend
--

SELECT pg_catalog.setval('public.admins_id_seq', 1, true);


--
-- Name: balances_id_seq; Type: SEQUENCE SET; Schema: public; Owner: backend
--

SELECT pg_catalog.setval('public.balances_id_seq', 1, false);


--
-- Name: coins_id_seq; Type: SEQUENCE SET; Schema: public; Owner: backend
--

SELECT pg_catalog.setval('public.coins_id_seq', 6, true);


--
-- Name: pairs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: backend
--

SELECT pg_catalog.setval('public.pairs_id_seq', 1, false);


--
-- Name: profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: backend
--

SELECT pg_catalog.setval('public.profiles_id_seq', 9, true);


--
-- Name: stakes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: backend
--

SELECT pg_catalog.setval('public.stakes_id_seq', 1, false);


--
-- Name: stats_id_seq; Type: SEQUENCE SET; Schema: public; Owner: backend
--

SELECT pg_catalog.setval('public.stats_id_seq', 1, false);


--
-- Name: tiers_id_seq; Type: SEQUENCE SET; Schema: public; Owner: backend
--

SELECT pg_catalog.setval('public.tiers_id_seq', 1, false);


--
-- Name: transactions_id_seq; Type: SEQUENCE SET; Schema: public; Owner: backend
--

SELECT pg_catalog.setval('public.transactions_id_seq', 1, false);


--
-- Name: admins admins_pkey; Type: CONSTRAINT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.admins
    ADD CONSTRAINT admins_pkey PRIMARY KEY (id);


--
-- Name: balances balances_pkey; Type: CONSTRAINT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.balances
    ADD CONSTRAINT balances_pkey PRIMARY KEY (id);


--
-- Name: coins coins_pkey; Type: CONSTRAINT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.coins
    ADD CONSTRAINT coins_pkey PRIMARY KEY (id);


--
-- Name: pairs pairs_pkey; Type: CONSTRAINT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.pairs
    ADD CONSTRAINT pairs_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: stakes stakes_pkey; Type: CONSTRAINT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.stakes
    ADD CONSTRAINT stakes_pkey PRIMARY KEY (id);


--
-- Name: stats stats_pkey; Type: CONSTRAINT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.stats
    ADD CONSTRAINT stats_pkey PRIMARY KEY (id);


--
-- Name: stats stats_user_id_coin_id_key; Type: CONSTRAINT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.stats
    ADD CONSTRAINT stats_user_id_coin_id_key UNIQUE (user_id, coin_id);


--
-- Name: tiers tiers_pkey; Type: CONSTRAINT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.tiers
    ADD CONSTRAINT tiers_pkey PRIMARY KEY (id);


--
-- Name: transactions transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: backend
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_pkey PRIMARY KEY (id);


--
-- Name: profiles set_timestamp; Type: TRIGGER; Schema: public; Owner: backend
--

CREATE TRIGGER set_timestamp BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.trigger_update_modified();


--
-- Name: stakes trigger_update_min_amount; Type: TRIGGER; Schema: public; Owner: backend
--

CREATE TRIGGER trigger_update_min_amount BEFORE UPDATE OF amount ON public.stakes FOR EACH ROW EXECUTE FUNCTION public.trigger_update_min_amount();


--
-- Name: stats update_last_fee; Type: TRIGGER; Schema: public; Owner: backend
--

CREATE TRIGGER update_last_fee BEFORE UPDATE OF fees ON public.stats FOR EACH ROW WHEN ((old.fees IS DISTINCT FROM new.fees)) EXECUTE FUNCTION public.update_last_fee();


--
-- Name: stats update_last_reward; Type: TRIGGER; Schema: public; Owner: backend
--

CREATE TRIGGER update_last_reward BEFORE UPDATE OF rewards ON public.stats FOR EACH ROW WHEN ((old.rewards IS DISTINCT FROM new.rewards)) EXECUTE FUNCTION public.update_last_reward();


--
-- PostgreSQL database dump complete
--

