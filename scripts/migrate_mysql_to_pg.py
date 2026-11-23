import os
import re
import sys
import time
import subprocess
from datetime import date, datetime

DUMP_PATH = r"D:\next\simbada-02\simbadaupgrade 20261119 1552.sql"
PSQL_EXE = r"C:\Program Files\PostgreSQL\18\bin\psql.exe"
PG_HOST = "127.0.0.1"
PG_PORT = "5432"
PG_USER = "postgres"
PG_DB = "dbsimbadatapsel"
LOG_DIR = r"C:\Users\ASUS\.gemini\antigravity\brain\b69404ce-83bb-450b-b707-4a03683c071a\scratch"

re_view_temp = re.compile(r"^-- Temporary table structure for view `([^`]+)`")
re_create_table = re.compile(r"^CREATE TABLE\s+`([^`]+)`")
re_col_def = re.compile(r"^\s*`([^`]+)`\s+(.+?)(?:,)?\s*$")
re_insert_head = re.compile(r"^INSERT INTO\s+`([^`]+)`\s*\(([^)]+)\)\s*VALUES\s*(.*)$", re.IGNORECASE)
re_date_val = re.compile(r"^(\d{4})-(\d{2})-(\d{2})$")
re_dt_val = re.compile(r"^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$")


def map_mysql_type(mysql_def: str):
    """Return (pg_type, col_kind, is_autoinc) where col_kind is one of:
    'int', 'numeric', 'date', 'timestamp', 'bit', 'text'
    """
    low = mysql_def.lower()
    is_auto = "auto_increment" in low

    # Extract base type
    m = re.match(r"^([a-z]+)(?:\s*\(([^)]+)\))?", low)
    if not m:
        return "TEXT", "text", is_auto
    base = m.group(1)
    args = m.group(2)

    if base in ("bigint", "int", "integer", "mediumint", "smallint", "tinyint"):
        # Always use BIGINT for unsigned/int/bigint to prevent overflow (e.g. admin.id > 2^31)
        if base in ("tinyint", "smallint") and "unsigned" not in low and not is_auto:
            return "INTEGER", "int", is_auto
        return "BIGINT", "int", is_auto
    if base in ("decimal", "numeric"):
        if args:
            return f"NUMERIC({args})", "numeric", is_auto
        return "NUMERIC", "numeric", is_auto
    if base in ("double", "float"):
        if args and "," in args:
            return f"NUMERIC({args})", "numeric", is_auto
        return "DOUBLE PRECISION", "numeric", is_auto
    if base == "date":
        return "DATE", "date", is_auto
    if base in ("datetime", "timestamp"):
        return "TIMESTAMP", "timestamp", is_auto
    if base == "bit":
        return "SMALLINT", "bit", is_auto
    if base in ("varchar", "char", "text", "tinytext", "mediumtext", "longtext", "enum", "set"):
        return "TEXT", "text", is_auto
    return "TEXT", "text", is_auto


def parse_schema(dump_path: str):
    """First quick pass: extract CREATE TABLE DDLs (skipping temporary view tables)."""
    temp_views = set()
    tables_meta = {}  # tname -> {cols: [(orig_name, pg_name, pg_type, kind, is_auto)], ddl: str}
    in_table = None
    buf = []

    with open(dump_path, "r", encoding="latin1", errors="replace") as f:
        for line in f:
            if line.startswith("-- Temporary table structure for view "):
                m = re_view_temp.match(line)
                if m:
                    temp_views.add(m.group(1))
                continue
            if in_table is None:
                if line.startswith("CREATE TABLE "):
                    m = re_create_table.match(line)
                    if m:
                        tname = m.group(1)
                        if tname not in temp_views:
                            in_table = tname
                            buf = [line]
            else:
                buf.append(line)
                if line.strip().endswith(";"):
                    cols = []
                    for bl in buf[1:-1]:
                        s = bl.strip()
                        if s.startswith("`"):
                            cm = re_col_def.match(bl)
                            if cm:
                                cname = cm.group(1)
                                cdef = cm.group(2)
                                pg_type, kind, is_auto = map_mysql_type(cdef)
                                cols.append((cname, cname.lower(), pg_type, kind, is_auto))
                    tables_meta[in_table] = {"cols": cols}
                    in_table = None
                    buf = []
    return tables_meta


def generate_pg_ddl(tables_meta: dict) -> str:
    stmts = []
    for tname in sorted(tables_meta.keys()):
        cols = tables_meta[tname]["cols"]
        col_lines = []
        for orig, pg_name, pg_type, kind, is_auto in cols:
            col_lines.append(f'  "{pg_name}" {pg_type}')
        stmt = f'DROP TABLE IF EXISTS "{tname.lower()}" CASCADE;\nCREATE TABLE "{tname.lower()}" (\n' + ",\n".join(col_lines) + "\n);\n"
        stmts.append(stmt)
    return "\n".join(stmts)


def run_psql_sql(sql_text: str):
    env = os.environ.copy()
    env["PGPASSWORD"] = ""
    proc = subprocess.run(
        [PSQL_EXE, "-h", PG_HOST, "-p", PG_PORT, "-U", PG_USER, "-d", PG_DB, "-v", "ON_ERROR_STOP=1", "-q"],
        input=sql_text.encode("utf-8"),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        env=env,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"psql failed:\nSTDOUT: {proc.stdout.decode(errors='replace')}\nSTDERR: {proc.stderr.decode(errors='replace')}")


def sanitize_date(val: str) -> str:
    if not val or val.startswith("0000-00-00") or val == "0000-00-00":
        return r"\N"
    m = re_date_val.match(val)
    if not m:
        return r"\N"
    y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
    if y < 1 or mo < 1 or mo > 12 or d < 1 or d > 31:
        return r"\N"
    try:
        date(y, mo, d)
        return val
    except ValueError:
        return r"\N"


def sanitize_timestamp(val: str) -> str:
    if not val or val.startswith("0000-00-00"):
        return r"\N"
    m = re_dt_val.match(val)
    if not m:
        # Maybe date only
        d = sanitize_date(val)
        return d
    y, mo, d, hh, mm, ss = map(int, m.groups())
    if y < 1 or mo < 1 or mo > 12 or d < 1 or d > 31 or hh > 23 or mm > 59 or ss > 59:
        return r"\N"
    try:
        datetime(y, mo, d, hh, mm, ss)
        return val
    except ValueError:
        return r"\N"


def escape_pg_copy(s: str) -> str:
    # Remove NUL bytes (PostgreSQL UTF8 forbids 0x00)
    if "\x00" in s:
        s = s.replace("\x00", "")
    # Escape backslash, tab, newline, carriage return for PG COPY text format
    return s.replace("\\", "\\\\").replace("\t", "\\t").replace("\n", "\\n").replace("\r", "\\r")


def parse_mysql_tuple(line: str, col_kinds: list) -> str:
    """Parse one MySQL tuple line like ` (val1,'str',NULL),` into a PG COPY TSV row."""
    s = line.strip()
    if s.endswith(";"):
        s = s[:-1]
    if s.endswith(","):
        s = s[:-1]
    if not (s.startswith("(") and s.endswith(")")):
        return None
    inner = s[1:-1]
    n = len(inner)
    i = 0
    fields = []
    col_idx = 0
    num_cols = len(col_kinds)

    while i <= n:
        # skip spaces
        while i < n and inner[i] == " ":
            i += 1
        if i >= n:
            break

        kind = col_kinds[col_idx] if col_idx < num_cols else "text"
        c = inner[i]

        if c == "'":
            # Quoted string
            i += 1
            chars = []
            while i < n:
                ch = inner[i]
                if ch == "\\":
                    i += 1
                    if i >= n:
                        break
                    esc = inner[i]
                    if esc == "n":
                        chars.append("\n")
                    elif esc == "r":
                        chars.append("\r")
                    elif esc == "t":
                        chars.append("\t")
                    elif esc == "0":
                        pass  # drop NUL
                    elif esc == "Z":
                        chars.append("\x1a")
                    else:
                        chars.append(esc)
                    i += 1
                elif ch == "'":
                    if i + 1 < n and inner[i + 1] == "'":
                        chars.append("'")
                        i += 2
                    else:
                        i += 1
                        break
                else:
                    chars.append(ch)
                    i += 1
            val = "".join(chars)
            if kind == "date":
                fields.append(sanitize_date(val))
            elif kind == "timestamp":
                fields.append(sanitize_timestamp(val))
            elif kind == "int":
                v = val.strip()
                if v == "":
                    fields.append(r"\N")
                else:
                    try:
                        fields.append(str(int(float(v))))
                    except ValueError:
                        fields.append(r"\N")
            elif kind == "numeric":
                v = val.strip()
                if v == "":
                    fields.append(r"\N")
                else:
                    try:
                        float(v)
                        fields.append(v)
                    except ValueError:
                        fields.append(r"\N")
            elif kind == "bit":
                if val in ("\x01", "1"):
                    fields.append("1")
                elif val in ("\x00", "0", ""):
                    fields.append("0")
                else:
                    fields.append(r"\N")
            else:
                fields.append(escape_pg_copy(val))
        else:
            # Unquoted token (NULL, number, b'0', 0x...)
            start = i
            while i < n and inner[i] != ",":
                i += 1
            tok = inner[start:i].strip()
            if tok.upper() == "NULL" or tok == "":
                fields.append(r"\N")
            elif kind == "bit":
                if tok in ("b'1'", "1", "0x01"):
                    fields.append("1")
                elif tok in ("b'0'", "0", "0x00"):
                    fields.append("0")
                else:
                    fields.append(r"\N")
            elif kind == "int":
                # Strip leading zeros from zerofill ints like 02147483649
                try:
                    fields.append(str(int(tok)))
                except ValueError:
                    try:
                        fields.append(str(int(float(tok))))
                    except ValueError:
                        fields.append(r"\N")
            elif kind == "numeric":
                try:
                    float(tok)
                    fields.append(tok)
                except ValueError:
                    fields.append(r"\N")
            elif kind == "date":
                fields.append(sanitize_date(tok))
            elif kind == "timestamp":
                fields.append(sanitize_timestamp(tok))
            else:
                fields.append(escape_pg_copy(tok))

        col_idx += 1
        # Advance past comma
        while i < n and inner[i] == " ":
            i += 1
        if i < n and inner[i] == ",":
            i += 1
        else:
            break

    if len(fields) != num_cols:
        # Pad or trim safely if rare malformed row
        while len(fields) < num_cols:
            fields.append(r"\N")
        if len(fields) > num_cols:
            fields = fields[:num_cols]

    return "\t".join(fields) + "\n"


class CopyStream:
    def __init__(self, table_name: str, pg_cols: list):
        self.table_name = table_name.lower()
        cols_sql = ", ".join(f'"{c}"' for c in pg_cols)
        copy_cmd = f'COPY "{self.table_name}" ({cols_sql}) FROM STDIN;'
        env = os.environ.copy()
        env["PGPASSWORD"] = ""
        self.proc = subprocess.Popen(
            [PSQL_EXE, "-h", PG_HOST, "-p", PG_PORT, "-U", PG_USER, "-d", PG_DB, "-v", "ON_ERROR_STOP=1", "-c", copy_cmd],
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            env=env,
            bufsize=1024 * 1024,
        )
        self.rows = 0
        self.buf = []

    def write_row(self, row_str: str):
        self.buf.append(row_str)
        self.rows += 1
        if len(self.buf) >= 2000:
            self.flush()

    def flush(self):
        if self.buf:
            data = "".join(self.buf).encode("utf-8", errors="replace")
            self.proc.stdin.write(data)
            self.buf.clear()

    def close(self):
        self.flush()
        self.proc.stdin.close()
        out, err = self.proc.communicate()
        if self.proc.returncode != 0:
            raise RuntimeError(
                f"COPY failed for {self.table_name} after {self.rows} rows:\n"
                f"STDOUT: {out.decode(errors='replace')}\nSTDERR: {err.decode(errors='replace')}"
            )
        return self.rows


def migrate():
    t0 = time.time()
    print("[1/4] Parsing schema from MySQL dump...", flush=True)
    tables_meta = parse_schema(DUMP_PATH)
    print(f"      Found {len(tables_meta)} real tables in {time.time() - t0:.1f}s.", flush=True)

    ddl_sql = generate_pg_ddl(tables_meta)
    ddl_path = os.path.join(LOG_DIR, "pg_schema.sql")
    with open(ddl_path, "w", encoding="utf-8") as f:
        f.write(ddl_sql)

    print("[2/4] Creating 87 PostgreSQL tables in dbsimbadatapsel...", flush=True)
    run_psql_sql(ddl_sql)
    print("      Tables created successfully.", flush=True)

    print("[3/4] Streaming 2.24 GB MySQL data via PostgreSQL COPY...", flush=True)
    cur_table = None
    cur_stream = None
    cur_col_kinds = None
    total_rows = 0
    table_stats = {}
    t_table_start = time.time()

    with open(DUMP_PATH, "r", encoding="latin1", errors="replace") as f:
        for line_no, line in enumerate(f, 1):
            if line.startswith("INSERT INTO "):
                m = re_insert_head.match(line)
                if not m:
                    continue
                tname = m.group(1)
                if tname not in tables_meta:
                    continue
                col_names_raw = [c.strip().strip("`") for c in m.group(2).split(",")]
                col_map = {c[0]: (c[1], c[3]) for c in tables_meta[tname]["cols"]}
                pg_cols = [col_map[c][0] for c in col_names_raw]
                col_kinds = [col_map[c][1] for c in col_names_raw]

                if cur_table != tname:
                    if cur_stream is not None:
                        r = cur_stream.close()
                        table_stats[cur_table] = r
                        total_rows += r
                        print(f"      -> {cur_table:38s} | {r:10,d} rows ({time.time() - t_table_start:.1f}s)", flush=True)
                    cur_table = tname
                    cur_col_kinds = col_kinds
                    cur_stream = CopyStream(tname, pg_cols)
                    t_table_start = time.time()

                # Check if tuple is on same line as INSERT INTO ... VALUES (...)
                rest = m.group(3).strip()
                if rest.startswith("("):
                    row_tsv = parse_mysql_tuple(rest, cur_col_kinds)
                    if row_tsv is not None:
                        cur_stream.write_row(row_tsv)
                continue

            if cur_stream is not None:
                if line.startswith(" (") or line.startswith("("):
                    row_tsv = parse_mysql_tuple(line, cur_col_kinds)
                    if row_tsv is not None:
                        cur_stream.write_row(row_tsv)
                        if cur_stream.rows % 250000 == 0:
                            print(f"         ... {cur_table}: {cur_stream.rows:,d} rows loaded ({time.time() - t_table_start:.1f}s)", flush=True)
                elif line.startswith("/*!40000 ALTER TABLE") and "ENABLE KEYS" in line:
                    r = cur_stream.close()
                    table_stats[cur_table] = r
                    total_rows += r
                    print(f"      -> {cur_table:38s} | {r:10,d} rows ({time.time() - t_table_start:.1f}s)", flush=True)
                    cur_stream = None
                    cur_table = None
                    cur_col_kinds = None

    if cur_stream is not None:
        r = cur_stream.close()
        table_stats[cur_table] = r
        total_rows += r
        print(f"      -> {cur_table:38s} | {r:10,d} rows ({time.time() - t_table_start:.1f}s)", flush=True)

    print(f"\n[4/4] Setting up sequences, views, and performance indexes...", flush=True)
    post_sql_parts = []

    # Sequences for auto-increment columns
    for tname, meta in sorted(tables_meta.items()):
        t_low = tname.lower()
        for orig, pg_name, pg_type, kind, is_auto in meta["cols"]:
            if is_auto:
                seq = f"{t_low}_{pg_name}_seq"
                post_sql_parts.append(
                    f'CREATE SEQUENCE IF NOT EXISTS "{seq}";\n'
                    f'ALTER TABLE "{t_low}" ALTER COLUMN "{pg_name}" SET DEFAULT nextval(\'"{seq}"\');\n'
                    f'SELECT setval(\'"{seq}"\', COALESCE((SELECT MAX("{pg_name}") FROM "{t_low}"), 1), true);\n'
                )

    # Local rek_108 view
    post_sql_parts.append("""
CREATE OR REPLACE VIEW rek_108 AS
SELECT kd_aset1_108 AS kd_rek, nm_aset1_108 AS nm_rek, ''::text AS ttlrek, 1 AS space FROM ms_akun_108
UNION
SELECT kd_aset2 AS kd_rek, nm_aset2 AS nm_rek, ''::text AS ttlrek, 2 AS space FROM ms_akun1_108
UNION
SELECT kd_aset3 AS kd_rek, nm_aset3 AS nm_rek, ''::text AS ttlrek, 3 AS space FROM ms_akun2_108
UNION
SELECT kd_aset4 AS kd_rek, nm_aset4 AS nm_rek, ''::text AS ttlrek, 4 AS space FROM ms_akun3_108
ORDER BY kd_rek;
""")

    # Key performance indexes for SIMBADA queries
    indexes = [
        ("admin", ["username"]),
        ("admin", ["id_grup"]),
        ("admin", ["kd_unit"]),
        ("admin", ["kd_upb"]),
        ("otori_menu_new", ["id_grup", "page_id"]),
        ("otori_menu", ["id_grup", "page_id"]),
        ("modul", ["page_id", "seqno"]),
        ("ms_unit", ["kd_unit"]),
        ("ms_unit", ["kd_skpd"]),
        ("ms_sub_unit", ["kd_sub"]),
        ("ms_upb", ["kd_upb"]),
        ("ms_upb", ["kd_unit"]),
        ("ms_ruangan", ["kd_upb", "kd_ruangan"]),
        ("ms_akun5", ["kd_aset5"]),
        ("ms_akun5", ["kd_aset108"]),
        ("ms_akun8", ["kd_akun8"]),
        ("tbl_ttd", ["kd_upb"]),
        ("tbl_kib_a", ["id"]),
        ("tbl_kib_a", ["kd_upb"]),
        ("tbl_kib_a", ["status"]),
        ("tbl_kib_b", ["id"]),
        ("tbl_kib_b", ["kd_upb"]),
        ("tbl_kib_b", ["status"]),
        ("tbl_kib_b", ["kd_aset108"]),
        ("tbl_kib_b", ["tgl_perolehan"]),
        ("tbl_kib_c", ["id"]),
        ("tbl_kib_c", ["kd_upb"]),
        ("tbl_kib_c", ["status"]),
        ("tbl_kib_d", ["id"]),
        ("tbl_kib_d", ["kd_upb"]),
        ("tbl_kib_d", ["status"]),
        ("tbl_kib_e", ["id"]),
        ("tbl_kib_e", ["kd_upb"]),
        ("tbl_kib_e", ["status"]),
        ("tbl_kib_e", ["tgl_perolehan"]),
        ("tbl_kib_f", ["id"]),
        ("tbl_kib_f", ["kd_upb"]),
        ("tbl_kib_g", ["id"]),
        ("tbl_kib_g", ["kd_upb"]),
        ("tbl_kib_h", ["id"]),
        ("tbl_rkbmd", ["kd_upb"]),
        ("tbl_rkpbmd", ["kd_upb"]),
        ("tbl_verifikasi_spm", ["no_spm"]),
        ("tbl_verifikasi_spm", ["kd_skpd"]),
        ("tbl_verifikasi_spm", ["tgl_spm"]),
        ("tbl_verifikasi_spm", ["status"]),
        ("trhpengadaan_modal", ["no_bukti"]),
        ("trhpengadaan_modal", ["kd_skpd"]),
        ("trhpengadaan_modal", ["tgl_bukti"]),
        ("trdpengadaan_modal", ["no_bukti"]),
        ("trhpenerimaan_brg", ["no_bukti"]),
        ("trhpenerimaan_brg", ["kd_skpd"]),
        ("trhpenerimaan_brg", ["tahun"]),
        ("trdpenerimaan_brg", ["no_bukti"]),
        ("trhpengeluaran_brg", ["no_bukti"]),
        ("trhpengeluaran_brg", ["kd_skpd"]),
        ("trhpengeluaran_brg", ["tahun"]),
        ("trdpengeluaran_brg", ["no_bukti"]),
        ("tbl_stock_opname", ["kd_skpd", "tahun"]),
        ("tbl_stock_opname", ["kd_upb", "tahun"]),
        ("tbl_stock_opname", ["no_bukti"]),
        ("tbl_stock_opname", ["kd_barang"]),
        ("saldo_persediaan", ["kd_skpd", "tahun"]),
        ("non_apbd", ["kd_skpd"]),
        ("non_apbd_detail", ["no_bukti"]),
        ("tbl_posting_penyusutan", ["kd_upb", "tahun"]),
        ("tbl_mutasi_b_head", ["no_mutasi"]),
        ("tbl_mutasi_c_head", ["no_mutasi"]),
        ("tbl_mutasi_d_head", ["no_mutasi"]),
        ("tbl_hapus_b_head", ["no_hapus"]),
    ]
    for tbl, cols in indexes:
        if tbl in [k.lower() for k in tables_meta.keys()]:
            idx_name = f"idx_{tbl}_{'_'.join(cols)}"
            cols_sql = ", ".join(f'"{c}"' for c in cols)
            post_sql_parts.append(f'CREATE INDEX IF NOT EXISTS "{idx_name}" ON "{tbl}" ({cols_sql});\n')

    post_sql_parts.append("ANALYZE;\n")
    post_sql = "\n".join(post_sql_parts)
    with open(os.path.join(LOG_DIR, "pg_post_migrate.sql"), "w", encoding="utf-8") as f:
        f.write(post_sql)

    t_idx = time.time()
    run_psql_sql(post_sql)
    print(f"      Sequences, views, indexes & ANALYZE done in {time.time() - t_idx:.1f}s!", flush=True)

    print(f"\n=== MIGRATION COMPLETE ===")
    print(f"Total tables: {len(tables_meta)}")
    print(f"Total rows imported: {total_rows:,d}")
    print(f"Total elapsed: {time.time() - t0:.1f}s")


if __name__ == "__main__":
    migrate()
