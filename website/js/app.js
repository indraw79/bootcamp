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

  function render() {
    const q = document.getElementById("cari").value.trim().toLowerCase();
    const hasil = semua.filter((p) =>
      (kategoriAktif === "Semua" || p.kategori === kategoriAktif) &&
      (!q || [p.nama, p.kode, p.merk, p.kategori, ...(p.varian || []).map((v) => v.warna)]
        .join(" ").toLowerCase().includes(q)));
    const wadah = document.getElementById("daftar-produk");
    wadah.replaceChildren(...hasil.map(kartuProduk));
    document.getElementById("jumlah").textContent = hasil.length + " produk";
  }

  function renderKategori() {
    const daftar = ["Semua", ...new Set(semua.map((p) => p.kategori))];
    const wadah = document.getElementById("kategori");
    wadah.replaceChildren(...daftar.map((k) => {
      const b = el("button", { type: "button", class: "chip", "aria-pressed": String(k === kategoriAktif), text: k });
      b.addEventListener("click", () => {
        kategoriAktif = k;
        renderKategori();
        render();
      });
      return b;
    }));
  }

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
