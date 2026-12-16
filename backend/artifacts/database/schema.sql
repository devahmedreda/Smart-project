BEGIN TRANSACTION;
CREATE TABLE application_status_history (
	id INTEGER NOT NULL,
	application_id INTEGER NOT NULL,
	previous_status VARCHAR(20),
	new_status VARCHAR(20) NOT NULL,
	changed_by_user_id INTEGER,
	note TEXT,
	changed_at DATETIME NOT NULL,
	PRIMARY KEY (id),
	FOREIGN KEY(application_id) REFERENCES applications (id) ON DELETE CASCADE,
	FOREIGN KEY(changed_by_user_id) REFERENCES users (id) ON DELETE SET NULL
);
CREATE TABLE applications (
	id INTEGER NOT NULL,
	scholarship_id INTEGER NOT NULL,
	student_user_id INTEGER NOT NULL,
	ai_match_score FLOAT NOT NULL,
	statement_of_purpose TEXT NOT NULL,
	status VARCHAR(20) NOT NULL,
	applied_at DATETIME NOT NULL,
	PRIMARY KEY (id),
	CONSTRAINT uq_application_student_scholarship UNIQUE (scholarship_id, student_user_id),
	CONSTRAINT ck_application_match_score CHECK (ai_match_score >= 0 AND ai_match_score <= 100),
	FOREIGN KEY(scholarship_id) REFERENCES scholarships (id) ON DELETE RESTRICT,
	FOREIGN KEY(student_user_id) REFERENCES users (id) ON DELETE RESTRICT
);
CREATE TABLE providers (
	id INTEGER NOT NULL,
	user_id INTEGER NOT NULL,
	organization_name VARCHAR(160) NOT NULL,
	country VARCHAR(8) NOT NULL,
	official_website VARCHAR(500) NOT NULL,
	is_verified BOOLEAN NOT NULL,
	PRIMARY KEY (id),
	CONSTRAINT uq_providers_user UNIQUE (user_id),
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE TABLE saved_scholarships (
	user_id INTEGER NOT NULL,
	scholarship_id INTEGER NOT NULL,
	created_at DATETIME NOT NULL,
	PRIMARY KEY (user_id, scholarship_id),
	CONSTRAINT uq_saved_scholarship UNIQUE (user_id, scholarship_id),
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE,
	FOREIGN KEY(scholarship_id) REFERENCES scholarships (id) ON DELETE CASCADE
);
CREATE TABLE scholarships (
	id INTEGER NOT NULL,
	provider_id INTEGER NOT NULL,
	title VARCHAR(200) NOT NULL,
	description TEXT NOT NULL,
	country VARCHAR(8) NOT NULL,
	target_degree VARCHAR(20) NOT NULL,
	required_major VARCHAR(60) NOT NULL,
	min_gpa FLOAT NOT NULL,
	funding_type VARCHAR(20) NOT NULL,
	funding_percentage FLOAT,
	requirements_text TEXT NOT NULL,
	deadline DATETIME NOT NULL,
	is_active BOOLEAN NOT NULL,
	review_status VARCHAR(20) NOT NULL,
	is_deleted BOOLEAN NOT NULL,
	created_at DATETIME NOT NULL,
	PRIMARY KEY (id),
	CONSTRAINT ck_scholarships_min_gpa CHECK (min_gpa >= 0 AND min_gpa <= 4),
	FOREIGN KEY(provider_id) REFERENCES providers (id) ON DELETE RESTRICT
);
CREATE TABLE student_profiles (
	user_id INTEGER NOT NULL,
	degree_level VARCHAR(20),
	major VARCHAR(60),
	gpa FLOAT,
	english_score FLOAT,
	skills JSON NOT NULL,
	extracted_cv_text TEXT NOT NULL,
	cv_file_name VARCHAR(255),
	cv_stored_name VARCHAR(80),
	cv_file_size INTEGER,
	cv_uploaded_at DATETIME,
	PRIMARY KEY (user_id),
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE,
	UNIQUE (cv_stored_name)
);
CREATE TABLE users (
	id INTEGER NOT NULL,
	full_name VARCHAR(120) NOT NULL,
	email VARCHAR(254) NOT NULL,
	password_hash VARCHAR(255) NOT NULL,
	role VARCHAR(20) NOT NULL,
	created_at DATETIME NOT NULL,
	PRIMARY KEY (id),
	CONSTRAINT uq_users_email UNIQUE (email)
);
CREATE INDEX ix_users_email ON users (email);
CREATE INDEX ix_users_role ON users (role);
CREATE INDEX ix_providers_is_verified ON providers (is_verified);
CREATE INDEX ix_providers_user_id ON providers (user_id);
CREATE INDEX ix_scholarships_provider_id ON scholarships (provider_id);
CREATE INDEX ix_scholarships_required_major ON scholarships (required_major);
CREATE INDEX ix_scholarships_review_status ON scholarships (review_status);
CREATE INDEX ix_scholarships_deadline ON scholarships (deadline);
CREATE INDEX ix_scholarships_public ON scholarships (is_active, review_status, deadline);
CREATE INDEX ix_scholarships_funding_type ON scholarships (funding_type);
CREATE INDEX ix_scholarships_target_degree ON scholarships (target_degree);
CREATE INDEX ix_scholarships_country ON scholarships (country);
CREATE INDEX ix_applications_scholarship_score ON applications (scholarship_id, ai_match_score);
CREATE INDEX ix_applications_scholarship_id ON applications (scholarship_id);
CREATE INDEX ix_applications_applied_at ON applications (applied_at);
CREATE INDEX ix_applications_status ON applications (status);
CREATE INDEX ix_applications_student_user_id ON applications (student_user_id);
CREATE INDEX ix_application_status_history_app_time ON application_status_history (application_id, changed_at);
CREATE INDEX ix_application_status_history_changed_by_user_id ON application_status_history (changed_by_user_id);
CREATE INDEX ix_application_status_history_application_id ON application_status_history (application_id);
COMMIT;
