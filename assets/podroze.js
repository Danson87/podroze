// Wspólny szablon strony podróży. Każda podróż ma tylko swój obiekt TRIP w index.html.
(function () {
  const T = window.TRIP;
  const MIES = ['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];
  const DNI = ['niedz.','pon.','wt.','śr.','czw.','pt.','sob.'];
  const d = s => new Date(s + 'T12:00:00');
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const from = d(T.from), to = d(T.to);
  const nights = Math.round((to - from) / 864e5);
  const range = from.getMonth() === to.getMonth()
    ? `${from.getDate()}–${to.getDate()} ${MIES[to.getMonth()]} ${to.getFullYear()}`
    : `${from.getDate()} ${MIES[from.getMonth()]} – ${to.getDate()} ${MIES[to.getMonth()]} ${to.getFullYear()}`;

  document.title = `${T.title} ${to.getFullYear()} · Nasze podróże`;
  const app = document.getElementById('app');

  // lista wszystkich punktów (numerowane w kolejności dni)
  const pts = [];
  T.days.forEach((day, di) => (day.places || []).forEach(p => pts.push({ ...p, day: di })));
  pts.forEach((p, i) => p.n = i + 1);

  const stats = (T.stats || [
    { v: nights + 1, k: 'dni' },
    { v: T.days.length, k: 'dni z wycieczkami' },
    { v: pts.length, k: 'miejsc na mapie' },
  ]);

  app.innerHTML = `
  <header class="hero">
    <img class="logo" src="../assets/logo.webp" alt="Nasze podróże">
    <div class="series">NASZE PODRÓŻE</div>
    <h1>${esc(T.title)} ${to.getFullYear()}</h1>
    ${T.subtitle ? `<div class="sub">${esc(T.subtitle)}</div>` : ''}
    <div class="dates">${range}</div>
  </header>
  <div class="wrap">
    <div class="stats">${stats.map(s => `<div class="stat"><b>${esc(s.v)}</b><span>${esc(s.k)}</span></div>`).join('')}</div>

    ${T.intro ? `<section><h2>O podróży</h2><p class="lead">${esc(T.intro)}</p></section>` : ''}

    <section>
      <h2>Mapa</h2><p class="lead">Nasza trasa</p>
      <div id="map"></div>
      <div class="legend">
        ${T.hotel ? '<span><i style="background:var(--navy)"></i>Nocleg</span>' : ''}
        <span><i style="background:var(--pink)"></i>Odwiedzone miejsca (numer = kolejność)</span>
        <span><i style="background:var(--teal)"></i>Lotnisko / port</span>
      </div>
    </section>

    <section>
      <h2>Dzień po dniu</h2><p class="lead">Przebieg podróży</p>
      <div class="days">
      ${T.days.map((day, di) => {
        const dt = d(day.date);
        const mine = pts.filter(p => p.day === di);
        return `<article class="day" data-day="${di}">
          <div class="date"><b>${dt.getDate()}.${String(dt.getMonth()+1).padStart(2,'0')}</b><span>${DNI[dt.getDay()]}</span></div>
          <div><h3>${esc(day.title)}</h3>${day.text ? `<p>${esc(day.text)}</p>` : ''}
          <div class="tags">${mine.map(p => `<span class="tag">${p.n}. ${esc(p.name)}</span>`).join('')}</div></div>
        </article>`;}).join('')}
      </div>
    </section>

    <section>
      <h2>Warte zobaczenia</h2><p class="lead">Miejsca z tej podróży</p>
      <div class="places">${pts.filter(p => p.note).map(p => `<div class="place" data-n="${p.n}"><h4>${esc(p.name)}<small>${p.n}</small></h4><p>${esc(p.note)}</p></div>`).join('')}</div>
    </section>

    ${T.tips && T.tips.length ? `<section class="tips"><h2>Na przyszłość</h2><ul>${T.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
  </div>
  <footer><a href="../">← Wszystkie podróże</a><br>Nasze podróże · Daniel P.</footer>`;

  if (!window.L) { document.getElementById('map').innerHTML = '<p style="padding:20px">Nie udało się wczytać mapy. Odśwież stronę.</p>'; return; }
  // mapa
  const map = L.map('map', { scrollWheelZoom: false });
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18, attribution: '&copy; OpenStreetMap'
  }).addTo(map);
  const icon = (cls, txt) => L.divIcon({ className: '', html: `<div class="pin ${cls}">${txt}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] });
  const all = [];
  const markers = {};
  (T.extra || []).forEach(p => { all.push([p.lat, p.lng]); L.marker([p.lat, p.lng], { icon: icon('port', p.icon || '✈') }).addTo(map).bindPopup(`<b>${esc(p.name)}</b>`); });
  if (T.hotel && T.hotel.lat) {
    all.push([T.hotel.lat, T.hotel.lng]);
    L.marker([T.hotel.lat, T.hotel.lng], { icon: icon('hotel', '⌂'), zIndexOffset: 500 }).addTo(map).bindPopup(`<b>${esc(T.hotel.name)}</b><br>Nocleg`);
  }
  pts.forEach(p => {
    all.push([p.lat, p.lng]);
    markers[p.n] = L.marker([p.lat, p.lng], { icon: icon(p.port ? 'port' : '', p.n) }).addTo(map)
      .bindPopup(`<b>${p.n}. ${esc(p.name)}</b><br>${esc(T.days[p.day].date.split('-').reverse().slice(0,2).join('.'))}${p.note ? '<br>' + esc(p.note) : ''}`);
  });
  // trasa każdej wycieczki: nocleg -> miejsca dnia
  T.days.forEach((day, di) => {
    const line = pts.filter(p => p.day === di).map(p => [p.lat, p.lng]);
    if (T.hotel && T.hotel.lat && line.length) line.unshift([T.hotel.lat, T.hotel.lng]);
    if (line.length > 1) L.polyline(line, { color: '#ff4da4', weight: 3, dashArray: '8 8', opacity: .85 }).addTo(map);
  });
  map.fitBounds(all, { padding: [30, 30] });

  document.querySelectorAll('.day').forEach(el => el.addEventListener('click', () => {
    document.querySelectorAll('.day').forEach(x => x.classList.toggle('active', x === el));
    const mine = pts.filter(p => p.day === +el.dataset.day);
    if (!mine.length) return;
    const b = mine.map(p => [p.lat, p.lng]);
    if (T.hotel && T.hotel.lat) b.push([T.hotel.lat, T.hotel.lng]);
    document.getElementById('map').scrollIntoView({ block: 'center' });
    map.flyToBounds(b, { padding: [50, 50], maxZoom: 13 });
    if (mine.length === 1) setTimeout(() => markers[mine[0].n].openPopup(), 700);
  }));
  document.querySelectorAll('.place').forEach(el => el.addEventListener('click', () => {
    const m = markers[el.dataset.n];
    document.getElementById('map').scrollIntoView({ block: 'center' });
    map.flyTo(m.getLatLng(), 13); setTimeout(() => m.openPopup(), 700);
  }));
})();
