import { NextRequest, NextResponse } from "next/server";
import { getSession, hashPassword } from "@/lib/auth";
import { query } from "@/lib/db";
import { buildUpbScope, getRoleCapability } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const section = searchParams.get("section") || "users"; // users | grup_menu | ttd | posting
  const q = (searchParams.get("q") || "").trim();
  const idGrup = (searchParams.get("id_grup") || "").trim();

  try {
    if (section === "users") {
      const cap = getRoleCapability(session.id_grup);
      if (!cap.canManageUsers) {
        return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
      }
      const params: unknown[] = [];
      const where: string[] = [];
      if (idGrup) {
        params.push(idGrup);
        where.push(`a.id_grup = $${params.length}`);
      }
      if (q) {
        params.push(`%${q}%`);
        where.push(
          `(a.username ILIKE $${params.length} OR a.nm_pengguna ILIKE $${params.length} OR a.ket ILIKE $${params.length} OR a.kd_upb ILIKE $${params.length})`
        );
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const { rows } = await query(
        `SELECT a.id, a.username, a.nm_pengguna, a.level, a.id_grup,
                COALESCE(g.nm_grup, a.id_grup) AS nm_grup,
                a.kd_bidang, a.kd_unit, a.kd_sub, a.kd_upb, a.ket, a.status, a.kunci, a.date_create
         FROM admin a
         LEFT JOIN admin_grup g ON g.id_grup = a.id_grup
         ${wSql}
         ORDER BY a.id_grup ASC, a.status DESC, a.username ASC
         LIMIT 250`,
        params
      );
      return NextResponse.json({ rows });
    }

    if (section === "grup_menu") {
      const targetGrup = idGrup || "01";
      const [groupsRes, modulesRes, otoriRes] = await Promise.all([
        query(`SELECT id_grup, nm_grup FROM admin_grup ORDER BY id_grup`),
        query(`SELECT kode, modul, page_id, url, seqno, level FROM modul ORDER BY page_id, seqno`),
        query<{ kode: string }>(`SELECT DISTINCT kode FROM otori_menu_new WHERE id_grup = $1`, [targetGrup]),
      ]);
      return NextResponse.json({
        selectedGroup: targetGrup,
        groups: groupsRes.rows,
        modules: modulesRes.rows,
        enabledCodes: otoriRes.rows.map((r) => (r.kode || "").trim()),
      });
    }

    if (section === "ttd") {
      const params: unknown[] = [];
      const where: string[] = [];
      const scope = buildUpbScope(session, "t.kd_upb", params);
      if (scope) where.push(scope);
      if (q) {
        params.push(`%${q}%`);
        where.push(`(t.nama ILIKE $${params.length} OR t.nip ILIKE $${params.length} OR t.jabatan ILIKE $${params.length} OR u.nm_upb ILIKE $${params.length})`);
      }
      const wSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const { rows } = await query(
        `SELECT t.id, t.kd_upb, COALESCE(u.nm_upb, t.kd_upb) AS nm_upb,
                t.nip, t.nama, t.jabatan, t.pangkat, t.kode
         FROM tbl_ttd t
         LEFT JOIN ms_upb u ON u.kd_upb = t.kd_upb
         ${wSql}
         ORDER BY t.kd_upb, t.id DESC
         LIMIT 200`,
        params
      );
      return NextResponse.json({ rows });
    }

    if (section === "posting") {
      const [locksRes, postingRes] = await Promise.all([
        query(
          `SELECT c.skpd, COALESCE(u.nm_unit, c.skpd) AS nm_unit, c.kunci, c.tahun_lock
           FROM client c
           LEFT JOIN ms_unit u ON u.kd_unit = c.skpd
           ORDER BY c.tahun_lock DESC, c.skpd ASC
           LIMIT 200`
        ),
        query(
          `SELECT tahun, COUNT(*) AS jml_skpd,
                  SUM(COALESCE(nilai_a,0)+COALESCE(nilai_b,0)+COALESCE(nilai_c,0)+COALESCE(nilai_d,0)+COALESCE(nilai_e,0)+COALESCE(nilai_f,0)) AS total_nilai
           FROM tbl_posting_kib
           GROUP BY tahun
           ORDER BY tahun DESC`
        ),
      ]);
      return NextResponse.json({ locks: locksRes.rows, postings: postingRes.rows });
    }

    return NextResponse.json({ error: "Section tidak dikenal" }, { status: 400 });
  } catch (error) {
    console.error("GET utilitas error:", error);
    return NextResponse.json({ error: "Gagal mengambil data utilitas" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);

  try {
    const body = await request.json();
    const section = String(body.section || "");

    if (section === "users") {
      if (!cap.canManageUsers) {
        return NextResponse.json({ error: "Hanya Admin/Admin Super yang dapat mengelola user" }, { status: 403 });
      }
      const username = String(body.username || "").trim();
      const password = String(body.password || "").trim();
      const nmPengguna = String(body.nm_pengguna || username).trim();
      if (!username || !password || !nmPengguna) {
        return NextResponse.json({ error: "Nama Pengguna, Username, dan Password wajib diisi" }, { status: 400 });
      }
      const existing = await query<{ id: number }>(
        `SELECT id FROM admin WHERE LOWER(TRIM(username)) = LOWER($1) LIMIT 1`,
        [username]
      );
      if (existing.rows.length > 0) {
        return NextResponse.json({ error: `Username "${username}" sudah terdaftar` }, { status: 400 });
      }
      const hashed = await hashPassword(password);
      const { rows } = await query(
        `INSERT INTO admin
          (username, password, nm_pengguna, level, kd_prov, id_grup, kd_kab_kota, kd_bidang,
           kd_unit, kd_sub, kd_upb, ket, status, date_create, kunci)
         VALUES ($1,$2,$3,$4,'12',$5,'2.10',$6,$7,$8,$9,$10,1,NOW(),0)
         RETURNING id`,
        [
          username,
          hashed,
          nmPengguna,
          String(body.level || "2"),
          String(body.id_grup || "03"),
          String(body.kd_bidang || ""),
          String(body.kd_unit || ""),
          String(body.kd_sub || ""),
          String(body.kd_upb || ""),
          String(body.ket || ""),
        ]
      );
      return NextResponse.json({ ok: true, id: rows[0]?.id });
    }

    if (section === "ttd") {
      const kdUpb = session.level === "4" ? session.kd_upb : String(body.kd_upb || session.kd_upb || "").trim();
      if (!kdUpb || !body.nama) {
        return NextResponse.json({ error: "UPB dan Nama Pejabat wajib diisi" }, { status: 400 });
      }
      const { rows } = await query(
        `INSERT INTO tbl_ttd (kd_upb, nip, nama, jabatan, pangkat, kode)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [
          kdUpb,
          body.nip || "",
          body.nama,
          body.jabatan || "",
          body.pangkat || "",
          body.kode || "PA",
        ]
      );
      return NextResponse.json({ ok: true, id: rows[0]?.id });
    }

    return NextResponse.json({ error: "Section tidak didukung" }, { status: 400 });
  } catch (error) {
    console.error("POST utilitas error:", error);
    return NextResponse.json({ error: "Gagal menyimpan data" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const cap = getRoleCapability(session.id_grup);

  try {
    const body = await request.json();
    const section = String(body.section || "");

    if (section === "users") {
      if (!cap.canManageUsers) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
      const id = Number(body.id);
      if (!id) return NextResponse.json({ error: "ID user wajib diisi" }, { status: 400 });

      // Protect Super Admin accounts from non-Super-Admin edits
      const targetRes = await query<{ id: number; id_grup: string }>(
        `SELECT id, id_grup FROM admin WHERE id = $1 LIMIT 1`,
        [id]
      );
      if (targetRes.rows.length === 0) {
        return NextResponse.json({ error: "User tidak ditemukan" }, { status: 404 });
      }
      const isSuperAdmin = session.id_grup === "01";
      if (!isSuperAdmin && (targetRes.rows[0].id_grup === "01" || body.id_grup === "01")) {
        return NextResponse.json(
          { error: "Hanya Admin Super yang dapat mengubah akun Admin Super" },
          { status: 403 }
        );
      }

      // Check duplicate username if changing username
      const nextUsername =
        typeof body.username === "string" && body.username.trim() !== ""
          ? body.username.trim()
          : null;
      if (nextUsername) {
        const dup = await query<{ id: number }>(
          `SELECT id FROM admin WHERE LOWER(TRIM(username)) = LOWER($1) AND id <> $2 LIMIT 1`,
          [nextUsername, id]
        );
        if (dup.rows.length > 0) {
          return NextResponse.json(
            { error: `Username "${nextUsername}" sudah digunakan oleh user lain` },
            { status: 400 }
          );
        }
      }

      if (body.password && String(body.password).trim() !== "") {
        const hashed = await hashPassword(String(body.password).trim());
        await query(`UPDATE admin SET password = $1 WHERE id = $2`, [hashed, id]);
      }

      await query(
        `UPDATE admin
         SET username = COALESCE($1, username),
             nm_pengguna = COALESCE($2, nm_pengguna),
             id_grup = COALESCE($3, id_grup),
             level = COALESCE($4, level),
             kd_bidang = COALESCE($5, kd_bidang),
             kd_unit = COALESCE($6, kd_unit),
             kd_sub = COALESCE($7, kd_sub),
             kd_upb = COALESCE($8, kd_upb),
             ket = COALESCE($9, ket),
             status = COALESCE($10, status),
             kunci = COALESCE($11, kunci)
         WHERE id = $12`,
        [
          nextUsername,
          body.nm_pengguna !== undefined ? String(body.nm_pengguna).trim() : null,
          body.id_grup ?? null,
          body.level ?? null,
          body.kd_bidang !== undefined ? String(body.kd_bidang) : null,
          body.kd_unit !== undefined ? String(body.kd_unit) : null,
          body.kd_sub !== undefined ? String(body.kd_sub) : null,
          body.kd_upb !== undefined ? String(body.kd_upb) : null,
          body.ket !== undefined ? String(body.ket) : null,
          body.status !== undefined ? Number(body.status) : null,
          body.kunci !== undefined ? Number(body.kunci) : null,
          id,
        ]
      );
      return NextResponse.json({ ok: true });
    }

    if (section === "grup_menu") {
      if (!cap.canManageGroups) {
        return NextResponse.json({ error: "Hanya Admin Super yang dapat mengatur hak akses grup" }, { status: 403 });
      }
      const idGrup = String(body.id_grup || "").trim();
      const kode = String(body.kode || "").trim();
      const enabled = Boolean(body.enabled);
      if (!idGrup || !kode) {
        return NextResponse.json({ error: "id_grup dan kode modul wajib diisi" }, { status: 400 });
      }

      if (enabled) {
        const modRes = await query<{ kode: string; modul: string; page_id: string; url: string }>(
          `SELECT kode, modul, page_id, url FROM modul WHERE kode = $1 LIMIT 1`,
          [kode]
        );
        if (modRes.rows.length > 0) {
          const m = modRes.rows[0];
          await query(`DELETE FROM otori_menu_new WHERE id_grup = $1 AND kode = $2`, [idGrup, kode]);
          await query(
            `INSERT INTO otori_menu_new (kode, modul, page_id, url, id_grup, sts)
             VALUES ($1, $2, $3, $4, $5, 0)`,
            [m.kode, m.modul, m.page_id, m.url, idGrup]
          );
        }
      } else {
        await query(`DELETE FROM otori_menu_new WHERE id_grup = $1 AND kode = $2`, [idGrup, kode]);
      }
      return NextResponse.json({ ok: true });
    }

    if (section === "posting_lock") {
      if (!cap.canPostingLaporan) return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
      await query(
        `UPDATE client SET kunci = $1 WHERE skpd = $2 AND tahun_lock = $3`,
        [Number(body.kunci ? 1 : 0), body.skpd, body.tahun_lock]
      );
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Section tidak valid" }, { status: 400 });
  } catch (error) {
    console.error("PATCH utilitas error:", error);
    return NextResponse.json({ error: "Gagal memperbarui data" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const section = searchParams.get("section");
  const id = Number(searchParams.get("id"));
  if (section === "ttd" && id) {
    await query(`DELETE FROM tbl_ttd WHERE id = $1`, [id]);
    return NextResponse.json({ ok: true });
  }
  if (section === "users" && id) {
    if (session.id_grup !== "01") {
      return NextResponse.json({ error: "Hanya Admin Super yang dapat menghapus user" }, { status: 403 });
    }
    if (id === session.id) {
      return NextResponse.json({ error: "Tidak dapat menghapus akun Anda sendiri yang sedang aktif" }, { status: 400 });
    }
    await query(`DELETE FROM admin WHERE id = $1`, [id]);
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Permintaan hapus tidak valid" }, { status: 400 });
}
