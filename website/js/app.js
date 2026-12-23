"use strict";

(function () {
  const cfg = window.ESA_CONFIG || {};
  const nomor = String(cfg.nomorWhatsApp || "").replace(/\D/g, "");
  const adaWA = /^62\d{8,13}$/.test(nomor);

  function linkWA(pesan) {
    return "https://wa.me/" + nomor + "?text=" + encodeURIComponent(pesan);
  }

  // Elemen dibuat dengan textContent (bukan innerHTML) supaya isi data
  // tidak pernah dijalankan sebagai HTML/script (mencegah XSS).
  function el(tag, props, children) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k === "text") node.textContent = v;
      else node.setAttribute(k, v);
    });
    (children || []).forEach((c) => node.appendChild(c));
    return node;
  }

  function pasangTombolWA(root) {
    root.querySelectorAll(".js-wa").forEach((a) => {
      if (!adaWA) { a.hidden = true; return; }
      a.href = linkWA(a.dataset.pesan || "Halo PT. Esa Jaya Mulia Sentosa");
    });
  }

  function amanGambar(path) {
    // Hanya izinkan gambar lokal di folder img/ (tidak ada URL luar atau javascript:).
    return /^img\/[\w\-./]+\.(png|jpe?g|webp|svg)$/i.test(path || "") && !path.includes("..")
      ? path
      : "img/placeholder.svg";
  }

  function adaKode(p) {
    // Kode kosong atau masih placeholder seperti "[kode]" tidak ditampilkan.
    return typeof p.kode === "string" && p.kode.trim() !== "" && !p.kode.startsWith("[");
  }

  function kartuProduk(p) {
    const varian = Array.isArray(p.varian) ? p.varian.filter((v) => v && v.warna) : [];
    let pilihan = varian[0] || null;
    const label = () => p.nama + (adaKode(p) ? " (" + p.kode + ")" : "") + (pilihan ? " - " + pilihan.warna : "");

    const img = el("img", {
      src: amanGambar(pilihan ? pilihan.gambar : p.gambar),
      alt: pilihan ? p.nama + " " + pilihan.warna : p.nama,
      loading: "lazy", width: "400", height: p.tinggi ? "667" : "400",
    });

    const spek = el("ul", { class: "spec" },
      (p.spesifikasi || []).map((s) => el("li", { text: s })));

    const tombolWA = adaWA
      ? el("a", { class: "btn btn-primary btn-block", target: "_blank", rel: "noopener noreferrer", text: "Tanya harga via WhatsApp" })
      : el("p", { class: "muted small", text: "Hubungi sales kami untuk info harga." });
    const perbaruiWA = () => {
      if (adaWA) tombolWA.href = linkWA("Halo PT. Esa Jaya Mulia Sentosa, saya ingin menanyakan produk: " + label());
    };
    perbaruiWA();

    const isi = [
      el("p", { class: "tag", text: p.kategori + (p.merk ? " · " + p.merk : "") }),
      el("h3", { text: p.nama }),
    ];
    if (adaKode(p)) isi.push(el("p", { class: "muted small", text: "Kode: " + p.kode }));

    if (varian.length > 1) {
      const tombol = varian.map((v) => {
        const b = el("button", { type: "button", class: "varian", "aria-pressed": String(v === pilihan), text: v.warna });
        b.addEventListener("click", () => {
          pilihan = v;
          img.src = amanGambar(v.gambar);
          img.alt = p.nama + " " + v.warna;
          tombol.forEach((t, i) => t.setAttribute("aria-pressed", String(varian[i] === v)));
          perbaruiWA();
        });
        return b;
      });
      isi.push(el("div", { class: "varian-list", role: "group", "aria-label": "Pilihan " + p.nama }, tombol));
    }
    isi.push(spek, tombolWA);

    return el("article", { class: "card product" + (p.tinggi ? " tinggi" : "") }, [img, el("div", { class: "product-body" }, isi)]);
  }

  let semua = [];
  let kategoriAktif = "Semua";
  // Saringan dari menu Kategori: { label, cocok(p) }; null = pakai chip kategori biasa.
  let saringanMenu = null;

  function render() {
    const q = document.getElementById("cari").value.trim().toLowerCase();
    const hasil = semua.filter((p) =>
      (saringanMenu ? saringanMenu.cocok(p) : (kategoriAktif === "Semua" || p.kategori === kategoriAktif)) &&
      (!q || [p.nama, p.kode, p.merk, p.kategori, p.sub, ...(p.varian || []).map((v) => v.warna)]
        .join(" ").toLowerCase().includes(q)));
    const wadah = document.getElementById("daftar-produk");
    wadah.replaceChildren(...hasil.map(kartuProduk));
    document.getElementById("jumlah").textContent = hasil.length + " produk" + (saringanMenu ? " · " + saringanMenu.label : "");
  }

  function renderKategori() {
    const daftar = ["Semua", ...new Set(semua.map((p) => p.kategori))];
    const wadah = document.getElementById("kategori");
    const chips = daftar.map((k) => {
      const b = el("button", { type: "button", class: "chip", "aria-pressed": String(!saringanMenu && k === kategoriAktif), text: k });
      b.addEventListener("click", () => {
        kategoriAktif = k;
        saringanMenu = null;
        renderKategori();
        render();
      });
      return b;
    });
    if (saringanMenu) {
      const x = el("button", { type: "button", class: "chip chip-saring", "aria-pressed": "true", text: saringanMenu.label + " ✕" });
      x.setAttribute("aria-label", "Hapus saringan " + saringanMenu.label);
      x.addEventListener("click", () => { saringanMenu = null; kategoriAktif = "Semua"; renderKategori(); render(); });
      chips.splice(1, 0, x);
    }
    wadah.replaceChildren(...chips);
  }

  // ---------- Menu Kategori (mega menu ringkas) ----------
  const GRUP = [
    { nama: "Pintu", w: "c1", kat: ["Pintu"] },
    { nama: "Atap & Genteng", w: "c2", kat: ["Atap & Genteng"] },
    { nama: "Air & Pipa", w: "c3", kat: ["Tandon", "Perlengkapan Pipa", "Kran"] },
    { nama: "Kamar Mandi", w: "c4", kat: ["Kamar Mandi"] },
    { nama: "Lain-lain", w: "c5", kat: [] },
  ];
  const TACO = [["HPL", "hpl"], ["Lantai Vinyl", "vinyl"], ["Lantai SPC", "spc"], ["Panel Dinding", "panel"]];
  const tombolMenu = document.querySelector(".tombol-kategori");
  const panelMenu = document.getElementById("menu-kategori");

  function bukaMenu(buka) {
    if (!tombolMenu || !panelMenu) return;
    panelMenu.hidden = !buka;
    tombolMenu.setAttribute("aria-expanded", String(buka));
    document.body.classList.toggle("mega-buka", buka);
  }

  function keProduk() {
    bukaMenu(false);
    document.getElementById("produk").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function pilihSaringan(label, cocok) {
    saringanMenu = { label, cocok };
    document.getElementById("cari").value = "";
    renderKategori();
    render();
    keProduk();
  }

  function saringTaco(jenis, label) {
    const bar = document.getElementById("taco-saring");
    document.querySelectorAll(".taco-kartu").forEach((k) => { k.hidden = !!jenis && k.dataset.jenis !== jenis; });
    if (bar) { bar.hidden = !jenis; bar.querySelector("span").textContent = jenis ? "Menampilkan: " + label : ""; }
  }

  function renderMenu() {
    const wadah = document.getElementById("mega-grup");
    if (!wadah) return;
    const dikenal = GRUP.flatMap((g) => g.kat);
    const kolom = GRUP.map((g) => {
      const anggota = semua.filter((p) => (g.kat.length ? g.kat.includes(p.kategori) : !dikenal.includes(p.kategori)));
      if (!anggota.length) return null;
      const subs = [...new Set(anggota.map((p) => p.sub || p.kategori))];
      const judul = el("button", { type: "button", class: "mega-judul", text: g.nama });
      judul.addEventListener("click", () => pilihSaringan(g.nama, (p) => anggota.includes(p)));
      const daftar = el("ul", {}, subs.map((s) => {
        const n = anggota.filter((p) => (p.sub || p.kategori) === s).length;
        const b = el("button", { type: "button", class: "mega-sub" }, [el("span", { text: s }), el("small", { text: String(n) })]);
        b.addEventListener("click", () => pilihSaringan(s, (p) => (p.sub || p.kategori) === s));
        return el("li", {}, [b]);
      }));
      return el("div", { class: "mega-kolom " + g.w }, [judul, daftar]);
    }).filter(Boolean);

    const judulTaco = el("a", { class: "mega-judul", href: "#taco", text: "Lantai & Dinding TACO" });
    judulTaco.addEventListener("click", () => { saringTaco(null); bukaMenu(false); });
    const daftarTaco = el("ul", {}, TACO.map(([label, jenis]) => {
      const n = document.querySelectorAll('.taco-kartu[data-jenis="' + jenis + '"]').length;
      const a = el("a", { class: "mega-sub", href: "#taco" }, [el("span", { text: label }), el("small", { text: String(n) })]);
      a.addEventListener("click", () => { saringTaco(jenis, "TACO " + label); bukaMenu(false); });
      return el("li", {}, [a]);
    }));
    kolom.push(el("div", { class: "mega-kolom c6" }, [judulTaco, daftarTaco]));
    wadah.replaceChildren(...kolom);
  }

  if (tombolMenu && panelMenu) {
    tombolMenu.addEventListener("click", (e) => { e.stopPropagation(); bukaMenu(panelMenu.hidden); });
    document.addEventListener("click", (e) => {
      if (!panelMenu.hidden && !panelMenu.contains(e.target) && e.target !== tombolMenu) bukaMenu(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panelMenu.hidden) { bukaMenu(false); tombolMenu.focus(); }
    });
    const unggulan = panelMenu.querySelector(".mega-unggulan");
    if (unggulan) unggulan.addEventListener("click", (e) => {
      e.preventDefault();
      const s = unggulan.dataset.sub;
      pilihSaringan(s, (p) => p.sub === s);
    });
  }
  const tombolSemuaTaco = document.querySelector("#taco-saring button");
  if (tombolSemuaTaco) tombolSemuaTaco.addEventListener("click", () => saringTaco(null));

  document.getElementById("tahun").textContent = new Date().getFullYear();
  pasangTombolWA(document);
  document.getElementById("cari").addEventListener("input", render);

  fetch("data/produk.json", { credentials: "omit" })
    .then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then((data) => {
      semua = Array.isArray(data) ? data : [];
      renderKategori();
      render();
      renderMenu();
    })
    .catch(() => {
      document.getElementById("jumlah").textContent =
        "Katalog gagal dimuat. Silakan hubungi kami lewat WhatsApp.";
    });
})();

// Tombol kembali ke atas
(() => {
  const b = document.querySelector(".ke-atas");
  if (!b) return;
  const cek = () => b.classList.toggle("tampil", window.scrollY > 600);
  window.addEventListener("scroll", cek, { passive: true });
  cek();
  b.addEventListener("click", (e) => {
    e.preventDefault();
    const halus = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: halus ? "smooth" : "auto" });
    history.replaceState(null, "", location.pathname + location.search);
  });
})();
