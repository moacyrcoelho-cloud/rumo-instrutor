/**
 * Migrações do banco (Cloudflare D1 / SQLite). Cada item roda uma vez, em ordem.
 * Para mudar o banco, ACRESCENTE um item no fim; nunca edite um que já rodou.
 */
export const MIGRATIONS: string[][] = [
	[
		`CREATE TABLE instructors (
			id TEXT PRIMARY KEY,
			email TEXT NOT NULL UNIQUE,
			name TEXT NOT NULL DEFAULT '',
			slug TEXT UNIQUE,
			phone TEXT NOT NULL DEFAULT '',
			city TEXT NOT NULL DEFAULT '',
			state TEXT NOT NULL DEFAULT '',
			bio TEXT NOT NULL DEFAULT '',
			car TEXT NOT NULL DEFAULT '',
			pix_key TEXT NOT NULL DEFAULT '',
			pix_name TEXT NOT NULL DEFAULT '',
			pix_city TEXT NOT NULL DEFAULT '',
			tz TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
			plan TEXT NOT NULL DEFAULT 'trial',
			trial_ends TEXT,
			schedule TEXT NOT NULL DEFAULT '{}',
			lesson_minutes INTEGER NOT NULL DEFAULT 50,
			created_at TEXT NOT NULL DEFAULT (datetime('now'))
		)`,
		`CREATE TABLE packages (
			id TEXT PRIMARY KEY,
			instructor_id TEXT NOT NULL REFERENCES instructors(id),
			name TEXT NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			lessons INTEGER NOT NULL,
			price_cents INTEGER NOT NULL,
			active INTEGER NOT NULL DEFAULT 1,
			position INTEGER NOT NULL DEFAULT 0
		)`,
		`CREATE INDEX packages_instructor ON packages(instructor_id)`,
		`CREATE TABLE students (
			id TEXT PRIMARY KEY,
			instructor_id TEXT NOT NULL REFERENCES instructors(id),
			name TEXT NOT NULL,
			phone TEXT NOT NULL,
			has_ladv INTEGER NOT NULL DEFAULT 0,
			guardian_name TEXT NOT NULL DEFAULT '',
			guardian_phone TEXT NOT NULL DEFAULT '',
			notes TEXT NOT NULL DEFAULT '',
			skills TEXT NOT NULL DEFAULT '{}',
			token TEXT NOT NULL UNIQUE,
			created_at TEXT NOT NULL DEFAULT (datetime('now')),
			UNIQUE (instructor_id, phone)
		)`,
		`CREATE TABLE purchases (
			id TEXT PRIMARY KEY,
			instructor_id TEXT NOT NULL REFERENCES instructors(id),
			student_id TEXT NOT NULL REFERENCES students(id),
			package_name TEXT NOT NULL,
			lessons INTEGER NOT NULL,
			price_cents INTEGER NOT NULL,
			status TEXT NOT NULL DEFAULT 'pending',
			token TEXT NOT NULL UNIQUE,
			created_at TEXT NOT NULL DEFAULT (datetime('now')),
			paid_at TEXT
		)`,
		`CREATE INDEX purchases_instructor ON purchases(instructor_id, created_at)`,
		`CREATE INDEX purchases_student ON purchases(student_id)`,
		`CREATE TABLE lessons (
			id TEXT PRIMARY KEY,
			instructor_id TEXT NOT NULL REFERENCES instructors(id),
			student_id TEXT NOT NULL REFERENCES students(id),
			date TEXT NOT NULL,
			time TEXT NOT NULL,
			status TEXT NOT NULL DEFAULT 'scheduled',
			created_at TEXT NOT NULL DEFAULT (datetime('now'))
		)`,
		`CREATE UNIQUE INDEX lessons_slot ON lessons(instructor_id, date, time) WHERE status IN ('scheduled', 'done')`,
		`CREATE INDEX lessons_student ON lessons(student_id)`,
		`CREATE TABLE blocks (
			instructor_id TEXT NOT NULL REFERENCES instructors(id),
			date TEXT NOT NULL,
			time TEXT NOT NULL DEFAULT '*',
			PRIMARY KEY (instructor_id, date, time)
		)`,
		`CREATE TABLE waitlist (
			id TEXT PRIMARY KEY,
			instructor_id TEXT NOT NULL REFERENCES instructors(id),
			student_id TEXT REFERENCES students(id),
			name TEXT NOT NULL,
			phone TEXT NOT NULL,
			prefs TEXT NOT NULL DEFAULT '',
			active INTEGER NOT NULL DEFAULT 1,
			created_at TEXT NOT NULL DEFAULT (datetime('now'))
		)`,
		`CREATE INDEX waitlist_instructor ON waitlist(instructor_id, active)`,
		`CREATE TABLE offers (
			token TEXT PRIMARY KEY,
			instructor_id TEXT NOT NULL REFERENCES instructors(id),
			date TEXT NOT NULL,
			time TEXT NOT NULL,
			claimed_by TEXT REFERENCES waitlist(id),
			claimed_at TEXT,
			created_at TEXT NOT NULL DEFAULT (datetime('now'))
		)`,
		`CREATE TABLE login_codes (
			email TEXT PRIMARY KEY,
			code_hash TEXT NOT NULL,
			expires_at INTEGER NOT NULL,
			attempts INTEGER NOT NULL DEFAULT 0
		)`,
		`CREATE TABLE sessions (
			id_hash TEXT PRIMARY KEY,
			instructor_id TEXT NOT NULL REFERENCES instructors(id),
			expires_at INTEGER NOT NULL
		)`
	],
	[
		`ALTER TABLE lessons ADD COLUMN note TEXT NOT NULL DEFAULT ''`,
		`CREATE TABLE expenses (
			id TEXT PRIMARY KEY,
			instructor_id TEXT NOT NULL REFERENCES instructors(id),
			date TEXT NOT NULL,
			kind TEXT NOT NULL,
			description TEXT NOT NULL DEFAULT '',
			amount_cents INTEGER NOT NULL,
			created_at TEXT NOT NULL DEFAULT (datetime('now'))
		)`,
		`CREATE INDEX expenses_instructor ON expenses(instructor_id, date)`
	],
	[
		`ALTER TABLE instructors ADD COLUMN photo TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE instructors ADD COLUMN photo_v INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE instructors ADD COLUMN credential TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE instructors ADD COLUMN since_year INTEGER`,
		`ALTER TABLE instructors ADD COLUMN approved INTEGER`
	],
	[
		// show_link = 0 quando o pedido veio de um telefone que já era de um aluno: a tela do Pix não mostra o link pessoal dele.
		`ALTER TABLE purchases ADD COLUMN show_link INTEGER NOT NULL DEFAULT 1`,
		`ALTER TABLE purchases ADD COLUMN buyer_name TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE purchases ADD COLUMN lesson_date TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE purchases ADD COLUMN lesson_time TEXT NOT NULL DEFAULT ''`,
		// Instrutor novo começa sem horários. Quem já tinha página no ar e nunca salvou
		// horários continua com a grade padrão que os alunos já viam.
		`UPDATE instructors SET schedule = '{"1":["07:00","08:00","09:00","10:00","14:00","15:00","16:00","17:00"],"2":["07:00","08:00","09:00","10:00","14:00","15:00","16:00","17:00"],"3":["07:00","08:00","09:00","10:00","14:00","15:00","16:00","17:00"],"4":["07:00","08:00","09:00","10:00","14:00","15:00","16:00","17:00"],"5":["07:00","08:00","09:00","10:00","14:00","15:00","16:00","17:00"],"6":["08:00","09:00","10:00","11:00"]}' WHERE slug IS NOT NULL AND schedule IN ('', '{}')`
	],
	[
		// Aula marcada junto com uma compra (para liberar os horários se a compra for cancelada).
		`ALTER TABLE lessons ADD COLUMN purchase_id TEXT`
	],
	[
		// Aluno tocou em "Já paguei": a reserva não vence mais sozinha.
		`ALTER TABLE purchases ADD COLUMN claimed_at TEXT`,
		`ALTER TABLE purchases ADD COLUMN expired INTEGER NOT NULL DEFAULT 0`
	],
	[
		// Intervalo entre aulas, usado para montar a grade de horários (a duração já existia em lesson_minutes).
		`ALTER TABLE instructors ADD COLUMN gap_minutes INTEGER NOT NULL DEFAULT 10`
	],
	[
		// Instrutor que aceita dinheiro na aula; forma de pagamento do pedido; aluno bloqueado pelo instrutor.
		`ALTER TABLE instructors ADD COLUMN accept_cash INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE purchases ADD COLUMN method TEXT NOT NULL DEFAULT 'pix'`,
		`ALTER TABLE students ADD COLUMN blocked INTEGER NOT NULL DEFAULT 0`
	],
	[
		// Ponto de encontro do aluno (onde o instrutor busca) e combinados do instrutor (regra de cancelamento).
		`ALTER TABLE students ADD COLUMN pickup TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE instructors ADD COLUMN rules TEXT NOT NULL DEFAULT ''`
	],
	[
		// Contador simples para limitar pedidos de código de acesso por e-mail e por endereço de rede.
		`CREATE TABLE rate_limits (
			key TEXT PRIMARY KEY,
			window_at INTEGER NOT NULL,
			n INTEGER NOT NULL DEFAULT 0
		)`
	],
	[
		// Aluno confirma, no link dele, que fez a aula (evita discussão sobre aula dada).
		`ALTER TABLE lessons ADD COLUMN confirmed_at TEXT`
	],
	[
		// Plano fundador: quem ocupa uma das vagas, o que já cumpriu e quando virou vitalício.
		`ALTER TABLE instructors ADD COLUMN founder_at TEXT`,
		`ALTER TABLE instructors ADD COLUMN founder_talk_at TEXT`,
		`ALTER TABLE instructors ADD COLUMN founder_quote TEXT NOT NULL DEFAULT ''`,
		`ALTER TABLE instructors ADD COLUMN founder_quote_public INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE instructors ADD COLUMN founder_lifetime_at TEXT`,
		// Dono do Rumo: a conta mais antiga. Até 21/12/2026 o código de acesso só chegava ao e-mail dele.
		`ALTER TABLE instructors ADD COLUMN is_owner INTEGER NOT NULL DEFAULT 0`,
		`UPDATE instructors SET is_owner = 1 WHERE id = (SELECT id FROM instructors ORDER BY created_at, rowid LIMIT 1)`,
		// Código do link de convite, sorteado aqui para não ficar escrito no código-fonte.
		`CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
		`INSERT INTO settings (key, value) VALUES ('founder_code', lower(hex(randomblob(5))))`
	]
];
