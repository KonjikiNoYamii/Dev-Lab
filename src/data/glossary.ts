const ESCAPE_RE = /[.*+?^${}()|[\]\\/]/g

function wrapTerm(term: string, def: string): string {
  return `<span class="glossary-term" tabindex="0" role="button" aria-label="Klik untuk penjelasan">${term}<span class="glossary-popup">${def}</span></span>`
}

export function highlightGlossaryTerms(html: string): string {
  // 1. Manual {g:term} syntax — untuk istilah pendek (3 karakter atau kurang)
  let result = html.replace(/\{g:([a-zA-Z0-9 _/-]+?)\}/g, (_, term: string) => {
    const key = term.toLowerCase().trim()
    const def = GLOSSARY[key]
    return def ? wrapTerm(term, def) : `{g:${term}}`
  })

  // 2. Auto-detect untuk istilah 4+ karakter (hindari false positive singkatan umum)
  const keys = Object.keys(GLOSSARY).filter(k => k.length >= 4).sort((a, b) => b.length - a.length)
  const escaped = keys.map(k => k.replace(ESCAPE_RE, '\\$&'))
  const regex = new RegExp(`(?![^<]*>)\\b(${escaped.join('|')})\\b(?![^<]*>)`, 'gi')
  result = result.replace(regex, (match) => {
    const key = keys.find(k => k.toLowerCase() === match.toLowerCase()) || match.toLowerCase()
    const def = GLOSSARY[key]
    return def ? wrapTerm(match, def) : match
  })

  return result
}

export const GLOSSARY: Record<string, string> = {
  // === DevOps / Linux ===
  sudo: "Perintah untuk menjalankan program sebagai user lain (default: root). Singkatan dari <b>superuser do</b>. Contoh: <code>sudo apt install nginx</code>",
  namespace: "Fitur Linux yang mengisolasi sumber daya sistem — PID, network, mount, UTS, IPC, dan User. Setiap container punya namespace sendiri sehingga tidak bisa melihat proses container lain.",
  cgroup: "Control group — fitur Linux untuk membatasi dan memonitor penggunaan resource (CPU, memory, disk I/O) sekelompok proses. Fondasi pembatasan resource di container.",
  "overlayfs": "Union filesystem yang memungkinkan beberapa layer direktori digabung jadi satu mount point. Docker menggunakan OverlayFS untuk image layering — layer base read-only + layer container writable.",
  "ci/cd": "Continuous Integration & Continuous Delivery/Deployment. CI: build + test otomatis setiap push. CD: deploy otomatis setelah CI lulus. Tujuannya feedback cepat dan rilis andal.",
  pipeline: "Rangkaian tahap otomatis dalam CI/CD: lint → test → build → deploy. Setiap tahap berurutan; jika satu gagal, pipeline berhenti.",
  commit: "Snapshot kode pada titik waktu tertentu di Git. Setiap commit punya hash unik (SHA-1), author, timestamp, dan pesan. <code>git commit -m 'pesan'</code>",
  branch: "Cabang pengembangan terisolasi di Git. Perubahan di branch tidak mempengaruhi branch lain. <code>git checkout -b fitur-baru</code>",
  merge: "Menggabungkan perubahan dari satu branch ke branch lain. <code>git merge fitur</code> — mentransfer commit dari branch fitur ke branch aktif.",
  rebase: "Memindahkan rangkaian commit ke ujung branch lain. Menghasilkan history linear. <b>Jangan rebase branch publik!</b>",
  "pull request": "Mekanisme GitHub/GitLab untuk meminta perubahan kode di-review sebelum di-merge. Disertai diskusi, review, dan CI check.",
  docker: "Platform containerization paling populer. Mengemas aplikasi + dependencies dalam image, menjalankannya sebagai container yang konsisten di lingkungan mana pun.",
  container: "Unit ringan yang membungkus aplikasi dan dependencies. Berbagi kernel host, start dalam detik. BUKAN VM — container adalah proses Linux yang diisolasi.",
  image: "Template read-only untuk membuat container. Berisi aplikasi + dependencies. Image terdiri dari layer-layer yang dapat di-cache dan di-share.",
  volume: "Mekanisme penyimpanan data persisten di Docker. Data di volume tetap ada meski container dihapus. <code>docker volume create mydata</code>",
  "bind mount": "Mount file/folder dari host ke container. Berguna untuk development (hot reload). <code>docker run -v $(pwd):/app ...</code>",
  dockerfile: "File teks berisi instruksi build image Docker. FROM, RUN, COPY, CMD, EXPOSE, dll. Setiap指令 = satu layer.",
  "docker compose": "Tool untuk mendefinisikan dan menjalankan multi-container Docker dengan file YAML. <code>docker-compose up -d</code>",
  kubernetes: "Platform orkestrasi container untuk deployment, scaling, dan management otomatis. Juga disebut K8s. Dikembangkan oleh Google.",
  pod: "Unit terkecil di Kubernetes. Berisi 1+ container yang share network dan volume. Container dalam pod bisa komunikasi via localhost.",
  deployment: "Resource Kubernetes yang mengelola ReplicaSet, mendukung rolling update, rollback, dan scaling. <code>kubectl create deployment nginx --image=nginx</code>",
  service: "Abstraksi network di Kubernetes yang menyediakan IP tetap dan load balancing ke pod. Tipe: ClusterIP, NodePort, LoadBalancer.",
  ingress: "Resource Kubernetes untuk routing HTTP/HTTPS dari luar ke service di dalam cluster. Mendukung host-based dan path-based routing.",
  terraform: "Tool Infrastructure as Code declarative dari HashiCorp. Bahasa HCL. Multi-cloud: AWS, Azure, GCP. <code>terraform plan && terraform apply</code>",
  iac: "Infrastructure as Code — mengelola infrastruktur (server, network, DB) melalui file konfigurasi yang terversion di Git. Tools: Terraform, Ansible, Pulumi.",
  ansible: "Tool configuration management agentless (via SSH). YAML playbook. Idempotent — menjalankan 1x = 100x hasilnya sama.",
  playbook: "File YAML Ansible berisi definisi host, tasks, dan konfigurasi. <code>ansible-playbook setup.yml</code>",
  idempotent: "Sifat operasi di mana menjalankannya berkali-kali memberi hasil yang sama. Ansible idempotent: jika server sudah di state yang diinginkan, tidak ada perubahan.",
  prometheus: "Monitoring system dan time-series database. Mengumpulkan metrik via pull model (HTTP scrape). Dikembangkan oleh Cloud Native Computing Foundation.",
  grafana: "Platform visualisasi dan dashboard untuk data time-series. Bisa connect ke Prometheus, InfluxDB, Elasticsearch, dan banyak sumber data lain.",
  elk: "Stack logging populer: Elasticsearch (search + storage), Logstash (pipeline), Kibana (visualization). Ditambah Filebeat untuk log shipping.",
  elasticsearch: "Search engine berbasis Lucene. Menyimpan dan mengindeks data untuk pencarian cepat. Port default: 9200 (HTTP), 9300 (transport).",
  kibana: "Dashboard visualisasi untuk Elasticsearch. Membuat grafik, diagram, dan alert dari data Elasticsearch. Port default: 5601.",
  git: "Version Control System terpopuler. Distributed — setiap developer punya salinan repo lengkap. Diciptakan Linus Torvalds 2005.",
  repository: "Tempat penyimpanan proyek Git — berisi seluruh file dan history commit. Bisa lokal atau remote (GitHub, GitLab). <code>git init</code> atau <code>git clone</code>",
  fork: "Salinan repo orang lain ke akun GitHub-mu. Bebas dimodifikasi tanpa mempengaruhi repo asli. Dasarnya kontribusi open source.",
  clone: "Mengunduh repo remote ke lokal. <code>git clone https://github.com/user/repo.git</code>",

  // === Networking ===
  tcp: "Transmission Control Protocol — protokol connection-oriented, reliable, terurut. Three-way handshake (SYN, SYN-ACK, ACK) sebelum kirim data. Cocok untuk HTTP, email, SSH.",
  udp: "User Datagram Protocol — protokol connectionless, cepat, tanpa jaminan pengiriman. Cocok untuk DNS, VoIP, streaming, gaming.",
  ip: "Internet Protocol — alamat logis perangkat di jaringan. IPv4 (32-bit, 192.168.1.1) dan IPv6 (128-bit, 2001:db8::1).",
  dns: "Domain Name System — menerjemahkan nama domain (google.com) ke IP (142.250.184.46). Seperti buku telepon internet.",
  dhcp: "Dynamic Host Configuration Protocol — memberikan konfigurasi network otomatis (IP, subnet, gateway, DNS) ke perangkat. Proses DORA: Discover, Offer, Request, Acknowledge.",
  http: "HyperText Transfer Protocol — protokol untuk web. Metode: GET, POST, PUT, PATCH, DELETE. Status code: 200 OK, 404 Not Found, 500 Internal Server Error.",
  https: "HTTP over TLS — versi aman HTTP. Data dienkripsi dengan SSL/TLS. Wajib untuk semua website modern. Port default: 443.",
  "ssl/tls": "Secure Sockets Layer / Transport Layer Security — protokol kriptografi untuk komunikasi aman di internet. TLS adalah pengganti SSL. Digunakan oleh HTTPS.",
  osi: "Open Systems Interconnection — model referensi 7 lapisan untuk jaringan komputer: Physical, Data Link, Network, Transport, Session, Presentation, Application.",
  encapsulation: "Proses menambahkan header setiap turun lapisan OSI. Data → L4 header (TCP) → L3 header (IP) → L2 header (Ethernet). Seperti amplop dalam amplop.",
  handshake: "Proses negosiasi koneksi TCP (three-way handshake): Client kirim SYN → Server balas SYN-ACK → Client kirim ACK. Koneksi siap.",
  subnet: "Subnetwork — pembagian jaringan IP menjadi segmen lebih kecil. Ditentukan oleh subnet mask (255.255.255.0 = /24).",
  cidr: "Classless Inter-Domain Routing — notasi IP dengan prefix length. Contoh: 192.168.1.0/24 berarti 256 IP dengan subnet mask 255.255.255.0.",
  nat: "Network Address Translation — menerjemahkan IP private ke public (dan sebaliknya). Menghemat alokasi IPv4. Semua perangkat di rumah pakai satu IP publik via NAT router.",
  gateway: "Titik akses keluar dari satu jaringan ke jaringan lain. Default gateway biasanya router yang menghubungkan jaringan lokal ke internet.",
  firewall: "Sistem keamanan yang memonitor dan mengontrol traffic jaringan berdasarkan aturan. Bisa hardware atau software. Linux: iptables/nftables.",
  iptables: "Firewall berbasis kernel Linux. Menggunakan table (filter, nat, mangle) dan chain (INPUT, OUTPUT, FORWARD) untuk aturan filtering paket.",
  routing: "Proses memilih jalur terbaik untuk paket data dari sumber ke tujuan. Router menggunakan routing table untuk keputusan forwarding.",
  switch: "Perangkat jaringan Layer 2 yang meneruskan frame berdasarkan MAC address. Menghubungkan perangkat dalam satu jaringan lokal (LAN).",
  router: "Perangkat jaringan Layer 3 yang meneruskan paket berdasarkan IP address. Menghubungkan jaringan berbeda (LAN ke internet).",
  arp: "Address Resolution Protocol — memetakan IP address ke MAC address dalam jaringan lokal. <code>ip neigh</code> untuk lihat ARP cache.",
  icmp: "Internet Control Message Protocol — protokol untuk pesan error dan diagnostik jaringan. Ping dan traceroute menggunakan ICMP.",
  ping: "Tool untuk tes konektivitas jaringan dengan mengirim paket ICMP Echo Request. Mengukur RTT (Round Trip Time) dan packet loss.",
  traceroute: "Tool untuk melacak rute paket dari sumber ke tujuan, menampilkan setiap hop. Berguna untuk identifikasi bottleneck jaringan.",
  mtu: "Maximum Transmission Unit — ukuran maksimum paket yang bisa dikirim melalui interface. Ethernet: 1500 bytes. Jika terlalu besar, paket di-fragmentasi.",
  vlan: "Virtual LAN — membagi satu switch fisik menjadi beberapa jaringan logis terisolasi. Trafik antar VLAN butuh router (inter-VLAN routing).",
  vpn: "Virtual Private Network — koneksi terenkripsi melalui internet ke jaringan pribadi. Tunnel aman untuk remote access atau site-to-site connection.",
  proxy: "Server perantara antara client dan server tujuan. Fungsi: caching, filtering, anonimitas. Reverse proxy (NGINX) sering untuk load balancing.",
  "load balancer": "Mendistribusikan traffic ke beberapa server untuk meningkatkan kapasitas dan ketersediaan. Algoritma: round-robin, least connections, IP hash.",
  vpc: "Virtual Private Cloud — jaringan virtual terisolasi di cloud (AWS, GCP, Azure). Kamu kontrol penuh: CIDR, subnet, routing, firewall.",
  "security group": "Firewall stateful di level instance cloud. Hanya support allow rules. Melindungi instance dari traffic yang tidak diinginkan.",
  "kernel": "Inti dari sistem operasi — mengelola hardware, proses, memory, dan device driver. Linux adalah kernel, bukan OS lengkap. Distribusi (Ubuntu, Fedora) = kernel + tools.",
  "scheduler": "Komponen kernel yang mengatur proses mana yang mendapat CPU, kapan, dan berapa lama. Algoritma: CFS (Completely Fair Scheduler) di Linux.",
  "daemon": "Proses latar belakang yang berjalan terus-menerus, biasanya sebagai service. Contoh: sshd (SSH daemon), systemd-journald, nginx.",
  "fork_process": "System call yang menduplikasi proses — proses anak (child process) dibuat dari proses induk (parent). PID anak berbeda, PPID menunjuk ke induk.",
  "init": "Proses pertama (PID 1) yang dijalankan kernel saat boot. Bertanggung jawab memulai semua service. Di Linux modern digantikan systemd.",
  "systemd": "System and Service Manager — init system modern untuk Linux. Mengelola service, mount, timer, dan logging. Perintah: <code>systemctl</code>, <code>journalctl</code>.",
  "sdlc": "Software Development Life Cycle — tahapan pengembangan software: planning, analysis, design, implementation, testing, deployment, maintenance.",
  "rolling update": "Strategi deploy dengan mengganti instance satu per satu — tidak ada downtime. Kubernetes dan Docker Swarm mendukung rolling update bawaan.",
  "canary": "Strategi deploy: rilis fitur ke sebagian kecil user dulu. Jika stabil, perluas ke semua user. Jika error, rollback hanya mempengaruhi sedikit user.",
  "blue green": "Strategi deploy: dua environment identik (blue = live, green = idle). Switch traffic instant antara green dan blue untuk zero-downtime deploy.",
  "dora metrics": "Empat metrik kunci DevOps oleh Google DORA: Deployment Frequency, Lead Time for Changes, Time to Restore Service, Change Failure Rate.",
  "sli": "Service Level Indicator — metrik kuantitatif yang mengukur aspek service. Contoh: latency p99 < 200ms, error rate < 1%.",
  "slo": "Service Level Objective — target nilai SLI dalam periode waktu. Contoh: 'p99 latency < 200ms selama 99.9% waktu dalam sebulan'.",
  "sla": "Service Level Agreement — kontrak dengan konsekuensi jika SLO tidak terpenuhi. Biasanya: jika uptime < 99.9%, dapat kredit/ganti rugi.",
  "reverse proxy": "Server perantara yang menerima request dari client dan meneruskannya ke backend. Fungsi: load balancing, caching, SSL termination, security. Contoh: NGINX, HAProxy.",
  "sidecar": "Pattern di mana container tambahan (sidecar) berjalan bersama container utama di pod yang sama. Sidecar menyediakan logging, monitoring, proxy. Populer di Service Mesh (Istio).",
  "service mesh": "Infrastruktur dedicated untuk komunikasi antar service. Sidecar proxy (Envoy) menangani traffic, observability, security. Contoh: Istio, Linkerd.",
  "immutable": "Tidak bisa diubah setelah dibuat. Image Docker immutable — setiap perubahan = layer baru. Infrastructure as Code juga immutable: deploy baru, bukan perbaiki yang rusak.",
  "orchestration": "Manajemen otomatis container: deployment, scaling, networking, health check. Kubernetes adalah platform orkestrasi container paling populer.",
  "declarative": "Mendeskripsikan 'apa' state akhir yang diinginkan, bukan 'bagaimana' mencapainya. Kubernetes dan Terraform declarative: <code>kubectl apply -f</code>, <code>terraform apply</code>.",
  "procedural": "Menulis langkah-langkah untuk mencapai state. Ansible procedural: write steps in YAML, execute sequentially.",
  "stateful": "Aplikasi yang menyimpan state/session di lokal — perlu persistent storage dan sticky session. Contoh: database, Redis.",
  "stateless": "Aplikasi yang tidak menyimpan state — setiap request independen. Mudah di-scale horizontal. Contoh: REST API tanpa session lokal.",
  "checksum": "Nilai hash untuk verifikasi integritas file. <code>sha256sum file.iso</code> — bandingkan dengan checksum resmi untuk memastikan file tidak rusak/dimodifikasi.",
  "signal": "Notifikasi asynchronous ke proses Linux. SIGTERM (15): graceful shutdown. SIGKILL (9): force kill. SIGHUP (1): reload config. SIGINT (2): Ctrl+C.",
  "mfa": "Multi-Factor Authentication — autentikasi dengan 2+ faktor: something you know (password), have (phone/TOTP), are (fingerprint).",
  "sso": "Single Sign-On — login sekali untuk akses banyak aplikasi. Protokol: OAuth 2.0, SAML, OpenID Connect. Contoh: 'Login with Google'.",
  "oauth": "Open Authorization — standar otorisasi delegasi. Memberi aplikasi third-party akses terbatas tanpa memberi password. Versi: OAuth 2.0 (saat ini).",
  "api key": "Token unik untuk autentikasi API. Dikirim via header <code>X-API-Key</code> atau query parameter. Simpan di environment variable, bukan di kode!",

  // === Security ===
  xss: "Cross-Site Scripting — serangan menyisipkan script berbahaya ke halaman web. Tipe: Reflected (via URL), Stored (via database), DOM-based (via JavaScript client).",
  csrf: "Cross-Site Request Forgery — serangan memaksa user terautentikasi menjalankan aksi tidak sadar (transfer uang, ganti password). Cegah dengan CSRF token dan SameSite cookie.",
  "sql injection": "Serangan menyisipkan query SQL berbahaya melalui input user. Contoh: input <code>' OR '1'='1</code> bisa membaca semua data. Cegah dengan prepared statement.",
  "cia triad": "Tiga pilar keamanan informasi: Confidentiality (kerahasiaan), Integrity (keutuhan), Availability (ketersediaan). Fondasi semua program keamanan siber.",
  encryption: "Proses mengubah data menjadi format tidak terbaca tanpa kunci. Simetris (AES — 1 kunci) dan Asimetris (RSA — public/private key).",
  hashing: "Fungsi satu arah yang mengubah input menjadi string fixed-length (hash). SHA-256, bcrypt. Untuk password: gunakan bcrypt/argon2, bukan SHA plain.",
  pki: "Public Key Infrastructure — sistem manajemen sertifikat digital. CA (Certificate Authority) menerbitkan sertifikat yang memverifikasi identitas server.",
  certificate: "Dokumen digital berisi public key + identitas + tanda tangan CA. Memungkinkan koneksi HTTPS aman. Let's Encrypt menyediakan gratis.",
  ransomware: "Malware yang mengenkripsi data korban dan meminta tebusan (biasanya Bitcoin) untuk kunci dekripsi. Tidak ada jaminan data kembali meski dibayar.",
  malware: "Malicious Software — program berbahaya. Jenis: virus, worm, trojan, ransomware, spyware, rootkit. Tujuan: mencuri, merusak, atau memata-matai.",
  virus: "Malware yang menyebar dengan menginfeksi file lain. Butuh host file dan interaksi manusia (misal: menjalankan file .exe).",
  worm: "Malware yang menyebar sendiri via jaringan tanpa perlu host file atau interaksi manusia. Contoh: Morris Worm 1988, WannaCry 2017.",
  trojan: "Malware menyamar sebagai program berguna. Tidak bisa mereplikasi diri. Contoh: game bajakan berisi keylogger.",
  phishing: "Serangan sosial engineering berupa email/pesan palsu yang tampak dari sumber terpercaya. Tujuannya mencuri kredensial atau menyebar malware.",
  ddos: "Distributed Denial of Service — membanjiri server dengan traffic dari banyak sumber hingga lumpuh. Mitigasi: CDN, rate limiting, scrubbing center.",
  ids: "Intrusion Detection System — memonitor traffic jaringan untuk aktivitas mencurigakan dan mengirim alert. Pasif (tidak blokir). Contoh: Snort.",
  ips: "Intrusion Prevention System — IDS + kemampuan blokir otomatis. Aktif (inline). Contoh: Snort inline, Cisco Firepower.",
  honeypot: "Server umpan yang sengaja dibuat rentan untuk menarik attacker. Semua aktivitas dipantau untuk mempelajari teknik dan TTPs attacker.",
  osint: "Open Source Intelligence — mengumpulkan informasi dari sumber publik: Google dorking, Shodan, whois, media sosial. Digunakan pentester dan investigator.",
  cve: "Common Vulnerabilities and Exposures — database publik kerentanan keamanan. Format: CVE-Tahun-Nomor (CVE-2024-1234). Digunakan untuk tracking patch.",
  "zero-day": "Kerentanan yang belum diketahui vendor dan belum ada patchnya. Paling berbahaya karena tidak ada pertahanan. Harga zero-day di pasar gelap bisa jutaan dolar.",
  patch: "Perbaikan software untuk menutup kerentanan keamanan atau bug. <b>Patch management</b> adalah proses rutin mengupdate sistem.",
  hardening: "Proses mengamankan sistem dengan mengurangi permukaan serangan: nonaktifkan service tidak perlu, tutup port, atur firewall, hapus user tidak aktif.",
  audit: "Pemeriksaan sistematis konfigurasi dan log untuk memastikan kepatuhan terhadap standar keamanan. Contoh: CIS Benchmark audit.",
  compliance: "Kepatuhan terhadap standar/regulasi: PCI DSS (kartu kredit), HIPAA (kesehatan), GDPR (data privacy), ISO 27001 (ISMS).",
}
