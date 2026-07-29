-- ============================================================
-- SRM-RSK — Schéma de la base de données
-- Moteur : SQLite
-- Généré le : 2026-07-13
-- ============================================================

-- Table: clients
CREATE TABLE IF NOT EXISTS clients (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id       INTEGER NOT NULL,
    client_nom      VARCHAR(255) NOT NULL,
    telephone       VARCHAR(50),
    email           VARCHAR(255),
    adresse         TEXT,
    num_compteur    VARCHAR(100) NOT NULL,
    numero_facture  VARCHAR(100),
    police          VARCHAR(100),
    agence          VARCHAR(255),
    coefficient     FLOAT DEFAULT 1.0,
    tarif           VARCHAR(50),
    type_tarif      VARCHAR(50),
    neighborhood    VARCHAR(255),
    latitude        FLOAT,
    longitude       FLOAT,
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_clients_id ON clients (id);
CREATE INDEX IF NOT EXISTS ix_clients_client_id ON clients (client_id);
CREATE INDEX IF NOT EXISTS ix_clients_neighborhood ON clients (neighborhood);
CREATE INDEX IF NOT EXISTS ix_clients_type_tarif ON clients (type_tarif);


-- Table: consommations
-- Consommation = (Index courant - Index precedent) * Coefficient
CREATE TABLE IF NOT EXISTS consommations (
    id                          INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id                   INTEGER NOT NULL,
    index_precedent             FLOAT,
    index_courant               FLOAT,
    consommation                FLOAT NOT NULL,
    nb_jour                     INTEGER,
    code_releve                 VARCHAR(10),
    date_releve_precedent       DATE,
    date_releve_courant         DATE,
    mois                        INTEGER,
    annee                       INTEGER,
    consommation_journaliere    FLOAT,
    created_at                  DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients (id)
);
CREATE INDEX IF NOT EXISTS ix_consommations_id ON consommations (id);
CREATE INDEX IF NOT EXISTS ix_consommations_client_id ON consommations (client_id);
CREATE INDEX IF NOT EXISTS ix_consommations_date ON consommations (date_releve_courant);
CREATE INDEX IF NOT EXISTS ix_consommations_client_date ON consommations (client_id, date_releve_courant);


-- Table: predictions
CREATE TABLE IF NOT EXISTS predictions (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id           INTEGER NOT NULL,
    model_name          VARCHAR(100) NOT NULL,
    prediction_date     DATE NOT NULL,
    predicted_value     FLOAT NOT NULL,
    lower_bound         FLOAT,
    upper_bound         FLOAT,
    confidence_score    FLOAT,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients (id)
);
CREATE INDEX IF NOT EXISTS ix_predictions_id ON predictions (id);
CREATE INDEX IF NOT EXISTS ix_predictions_client_id ON predictions (client_id);
CREATE INDEX IF NOT EXISTS ix_predictions_date ON predictions (prediction_date);


-- Table: anomalies
CREATE TABLE IF NOT EXISTS anomalies (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id           INTEGER NOT NULL,
    consommation_id     INTEGER,
    anomaly_type        VARCHAR(100) NOT NULL,
    anomaly_score       FLOAT,
    severity            VARCHAR(50),
    description         TEXT,
    mois                INTEGER,
    annee               INTEGER,
    detected_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients (id),
    FOREIGN KEY (consommation_id) REFERENCES consommations (id)
);
CREATE INDEX IF NOT EXISTS ix_anomalies_id ON anomalies (id);
CREATE INDEX IF NOT EXISTS ix_anomalies_client_id ON anomalies (client_id);
CREATE INDEX IF NOT EXISTS ix_anomalies_severity ON anomalies (severity);
CREATE INDEX IF NOT EXISTS ix_anomalies_detected_at ON anomalies (detected_at);


-- Table: neighborhood_stats
CREATE TABLE IF NOT EXISTS neighborhood_stats (
    id                      INTEGER PRIMARY KEY AUTOINCREMENT,
    neighborhood_name       VARCHAR(255) NOT NULL,
    total_consumption       FLOAT,
    avg_consumption         FLOAT,
    client_count            INTEGER,
    predicted_consumption   FLOAT,
    anomaly_count           INTEGER,
    updated_at              DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS ix_neighborhood_stats_id ON neighborhood_stats (id);
CREATE INDEX IF NOT EXISTS ix_neighborhood_stats_name ON neighborhood_stats (neighborhood_name);


-- Table: pipeline_runs
CREATE TABLE IF NOT EXISTS pipeline_runs (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    status              VARCHAR(50) NOT NULL,
    started_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    completed_at        DATETIME,
    duration_seconds    FLOAT,
    best_model          VARCHAR(100),
    metrics             TEXT,
    error_message       TEXT,
    logs                TEXT
);
CREATE INDEX IF NOT EXISTS ix_pipeline_runs_id ON pipeline_runs (id);
CREATE INDEX IF NOT EXISTS ix_pipeline_runs_status ON pipeline_runs (status);


-- Table: training_versions (Apprentissage Continu)
CREATE TABLE IF NOT EXISTS training_versions (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    version         INTEGER NOT NULL,
    model_name      VARCHAR(100) NOT NULL,
    metrics         TEXT,
    training_date   DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_hash       VARCHAR(256),
    is_active       BOOLEAN DEFAULT 0,
    notes           TEXT
);
CREATE INDEX IF NOT EXISTS ix_training_versions_id ON training_versions (id);
CREATE INDEX IF NOT EXISTS ix_training_versions_version ON training_versions (version);


-- Types de tarifs autorisés :
-- DOMESTIQUE, PATENTE, FORCE_MOTRICE, ECLAIRAGE_ADMINISTRATIF, ECLAIRAGE_PRIVE, ECLAIRAGE_PUBLIC
-- Formule de consommation : (Index courant - Index precedent) x Coefficient
