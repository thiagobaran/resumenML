// Secciones: comisiones, envíos y Flex, publicidad y Mercado Pago (datos inventados, estables por empresa)
(() => {
  const R = window.RML;
  const { prods, plata, pct, ventas, unid, sum, C } = R;
  const $ = (id) => document.getElementById(id);
  const n0 = (n) => Math.round(n).toLocaleString('es-AR');
  const ICON = { pierde: '▼', bajo: '!', bien: '✓' };
  const est = (cl, tx) => `<span class="est est-${cl}"><span aria-hidden="true">${ICON[cl]}</span> ${tx}</span>`;
  const li = (cl, html) => `<li class="al al-${cl}"><span class="est est-${cl}" aria-hidden="true">${ICON[cl]}</span><span>${html}</span></li>`;
  const tipOn = (el, html) => {
    el.addEventListener('mousemove', (e) => R.mostrarTip(e, html));
    el.addEventListener('mouseleave', R.ocultarTip);
    el.addEventListener('focus', () => { const r = el.getBoundingClientRect(); R.mostrarTip({ clientX: r.left + r.width / 2, clientY: r.top }, html); });
    el.addEventListener('blur', R.ocultarTip);
  };

  // Números al azar pero siempre iguales para la misma empresa
  let s = 2166136261; for (const ch of R.empresa + R.rubro) { s ^= ch.charCodeAt(0); s = Math.imul(s, 16777619); }
  const rnd = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const entre = (a, b) => a + rnd() * (b - a);
  const nVenta = () => '2000' + String(Math.floor(entre(1e8, 9.99e8)));

  // ---------- Pestañas ----------
  const tabs = [...document.querySelectorAll('.tabs [role=tab]')];
  function ir(nombre, foco) {
    tabs.forEach((b) => {
      const on = b.dataset.tab === nombre;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      $('p-' + b.dataset.tab).hidden = !on;
      if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (on && foco) b.focus();
    });
    history.replaceState(null, '', location.search + '#' + nombre);
    R.ocultarTip();
  }
  tabs.forEach((b, i) => {
    b.addEventListener('click', () => ir(b.dataset.tab));
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d) { e.preventDefault(); ir(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true); }
    });
  });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-ir]'); if (b) { ir(b.dataset.ir); scrollTo({ top: 0, behavior: 'smooth' }); } });

  // ---------- Comisiones ----------
  const comFijo = sum.comision + sum.fijo;
  $('c-total').textContent = plata(comFijo);
  $('c-total-p').textContent = pct(comFijo / ventas) + ' de lo vendido (comisión y cargo fijo)';
  $('c-cuotas').textContent = plata(sum.cuotas);
  $('c-cuotas-p').textContent = sum.cuotas ? pct(sum.cuotas / ventas) + ' de lo vendido, por ofrecer cuotas' : 'No ofrecés cuotas';
  $('c-iva').textContent = plata(sum.impuestos);

  $('c-tabla').innerHTML = prods.map((p) => {
    const q = p.partes; const tot = q.comision + q.cuotas + q.fijo + q.impuestos;
    return `<tr><td>${p.nombre}</td><td>${p.premium ? 'Premium' : 'Clásica'}</td>
      <td class="n">${plata(q.comision)} <small>(${pct(p.premium ? C.comisionPremium : C.comisionClasica)})</small></td>
      <td class="n">${q.cuotas ? plata(q.cuotas) : '-'}</td><td class="n">${q.fijo ? plata(q.fijo) : '-'}</td>
      <td class="n">${plata(q.impuestos)}</td><td class="n"><b>${plata(tot)}</b></td><td class="n">${pct(tot / p.precio)}</td></tr>`;
  }).join('');

  // Evolución: cuánto se lleva ML cada mes
  const mlPct = (sum.comision + sum.cuotas + sum.fijo + sum.envio + sum.impuestos + sum.publicidad) / ventas;
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const mesFin = (new Date().getMonth() + 11) % 12;
  const paso = entre(0.004, 0.008);
  const serie = Array.from({ length: 6 }, (_, i) => ({ mes: meses[(mesFin - 5 + i + 12) % 12], v: i === 5 ? mlPct : mlPct - (5 - i) * paso + entre(-0.003, 0.003) }));
  (function linea() {
    const W = 520, H = 210, L = 40, Rr = 58, T = 14, B = 28;
    const lo = Math.floor(Math.min(...serie.map((d) => d.v)) * 100 - 1), hi = Math.ceil(Math.max(...serie.map((d) => d.v)) * 100 + 1);
    const x = (i) => L + (i * (W - L - Rr)) / 5, y = (v) => T + ((hi - v * 100) * (H - T - B)) / (hi - lo);
    const ticks = [lo, Math.round((lo + hi) / 2), hi];
    const pts = serie.map((d, i) => `${x(i)},${y(d.v)}`).join(' ');
    $('c-linea').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Porcentaje de las ventas que se llevó Mercado Libre en los últimos 6 meses">
      ${ticks.map((t) => `<line class="grid" x1="${L}" x2="${W - Rr}" y1="${y(t / 100)}" y2="${y(t / 100)}"/><text class="eje" x="${L - 6}" y="${y(t / 100) + 4}" text-anchor="end">${t}%</text>`).join('')}
      ${serie.map((d, i) => `<text class="eje" x="${x(i)}" y="${H - 8}" text-anchor="middle">${d.mes}</text>`).join('')}
      <polyline class="serie" points="${pts}"/>
      ${serie.map((d, i) => `<circle class="pto" cx="${x(i)}" cy="${y(d.v)}" r="4.5" tabindex="0" data-i="${i}"/>`).join('')}
      <text class="et-fin" x="${x(5) + 10}" y="${y(mlPct) + 4}">${pct(mlPct)}</text>
    </svg>`;
    $('c-linea').querySelectorAll('.pto').forEach((c) => { const d = serie[c.dataset.i]; tipOn(c, `<b>${d.mes}</b><br>${pct(d.v)} de lo vendido`); });
    const subio = mlPct - serie[0].v;
    $('c-linea-nota').innerHTML = `Desde ${serie[0].mes} subió <b>${(subio * 100).toLocaleString('es-AR', { maximumFractionDigits: 1 })} puntos</b>. Con lo que vendés hoy, son <b>${plata(subio * ventas)}</b> más por mes.`;
  })();

  const cAl = [];
  const prem = prods.filter((p) => p.premium).sort((a, b) => b.partes.cuotas * b.vendidas - a.partes.cuotas * a.vendidas)[0];
  if (prem) {
    const ahorro = prem.precio * (C.comisionPremium - C.comisionClasica + C.cuotas) * (1 + C.ivaSobreCargos);
    cAl.push(li('bajo', `<b>${prem.nombre}</b> está en Premium. En Clásica pagaría ${plata(ahorro)} menos por venta (${plata(ahorro * prem.vendidas)} en el mes), pero sin cuotas. Vale probarlo una semana y comparar.`));
  }
  const barato = prods.filter((p) => p.partes.fijo).sort((a, b) => b.partes.fijo / b.precio - a.partes.fijo / a.precio)[0];
  if (barato) cAl.push(li('bajo', `En <b>${barato.nombre}</b> el cargo fijo es el ${pct(barato.partes.fijo / barato.precio)} del precio. Si lo publicás en pack de 2, pagás un solo cargo fijo cada dos unidades.`));
  prods.filter((p) => p.precio >= C.limiteFijo && p.precio < C.limiteFijo * 1.25).forEach((p) => {
    const abajo = R.venta(C.limiteFijo - 100, p);
    if (abajo.queda > p.queda) cAl.push(li('bien', `<b>${p.nombre}</b> cuesta ${plata(p.precio)}. A ${plata(C.limiteFijo - 100)} el envío gratis deja de ser obligatorio y te queda ${plata(abajo.queda - p.queda)} más por venta.`));
  });
  if (!cAl.length) cAl.push(li('bien', 'No encontramos cargos fuera de lo normal este mes.'));
  $('c-alertas').innerHTML = cAl.slice(0, 4).join('');

  // ---------- Envíos y Flex ----------
  const fFull = entre(0.1, 0.18), fFlex = entre(0.24, 0.34);
  const nFull = Math.round(unid * fFull), nFlex = Math.round(unid * fFlex), nColecta = unid - nFull - nFlex;
  const grandes = prods.filter((p) => p.precio >= C.limiteFijo);
  const uGrandes = grandes.reduce((a, p) => a + p.vendidas, 0) || 1;
  const envProm = sum.envio / uGrandes || 7800;
  const almac = Math.round(entre(380, 620) / 10) * 10; // por unidad guardada en Full
  const zonas = [
    { z: 'Cerca (tu zona)', paga: 4990, cad: 3800 }, { z: 'Zona cercana', paga: 6990, cad: 5600 },
    { z: 'Zona lejana', paga: 8990, cad: 8200 }, { z: 'Zona muy lejana', paga: 10490, cad: 11500 },
  ];
  const repart = [0.46, 0.3, 0.16, 0.08];
  zonas.forEach((z, i) => (z.n = Math.round(nFlex * repart[i])));
  const costoEnvios = sum.envio + nFull * almac;
  $('e-cant').textContent = n0(unid);
  $('e-cant-p').textContent = `${n0(nColecta)} por colecta, ${n0(nFlex)} por Flex y ${n0(nFull)} desde Full`;
  $('e-costo').textContent = plata(costoEnvios);
  $('e-costo-p').textContent = `Envío gratis de los productos de más de ${plata(C.limiteFijo)} y depósito en Full`;

  function flex() {
    let tot = 0;
    $('e-flex-tabla').querySelectorAll('tr').forEach((tr, i) => {
      const z = zonas[i]; z.cad = Math.max(0, Number(tr.querySelector('input').value) || 0);
      const d = z.paga - z.cad; tot += d * z.n;
      const c = tr.querySelector('.dif'); c.textContent = plata(d) + ' por envío'; c.className = 'n dif ' + (d < 0 ? 'neg' : 'pos');
    });
    $('e-flex').textContent = plata(tot);
    $('e-flex-p').textContent = `${n0(nFlex)} envíos que hiciste con tu cadete`;
    const malas = zonas.filter((z) => z.paga < z.cad);
    $('e-flex-res').innerHTML = malas.length
      ? `${est('pierde', 'Ojo')} En ${malas.map((z) => z.z.toLowerCase()).join(' y ')} perdés plata con cada envío Flex: ${plata(malas.reduce((a, z) => a + (z.cad - z.paga) * z.n, 0))} en el mes. Sacando esa zona de tu cobertura Flex, esos envíos salen por colecta.`
      : `${est('bien', 'Bien')} En todas las zonas Mercado Libre te paga más de lo que te cobra el cadete.`;
  }
  $('e-flex-tabla').innerHTML = zonas.map((z) => `<tr><td>${z.z}</td><td class="n">${n0(z.n)}</td><td class="n">${plata(z.paga)}</td>
    <td class="n"><span class="precio-in chico"><span>$</span><input type="number" min="0" step="100" value="${z.cad}" aria-label="Lo que te cobra el cadete en ${z.z.toLowerCase()}"></span></td><td class="n dif"></td></tr>`).join('');
  $('e-flex-tabla').addEventListener('input', flex);
  flex();

  const flexProm = zonas.reduce((a, z) => a + (z.cad - z.paga) * z.n, 0) / (nFlex || 1);
  const modos = [
    { k: 'Colecta', v: envProm, d: 'Lo que pagás por el envío gratis de cada paquete que retira Mercado Libre' },
    { k: 'Full', v: envProm * 0.88 + almac, d: `Envío más ${plata(almac)} de depósito por unidad` },
    { k: 'Flex', v: flexProm, d: flexProm < 0 ? 'Mercado Libre te paga más de lo que cuesta el cadete' : 'Lo que pagás de cadete menos lo que te paga Mercado Libre' },
  ];
  const maxM = Math.max(...modos.map((m) => Math.abs(m.v)));
  $('e-barras').innerHTML = modos.map((m) => `<div class="b-fila${m.v < 0 ? ' b-queda' : ''}" role="listitem" tabindex="0">
      <span class="b-et">${m.k}</span><span class="b-pista"><span class="b-barra" style="width:${Math.max(1, (Math.abs(m.v) / maxM) * 100)}%"></span></span>
      <span class="b-val">${m.v < 0 ? '+' + plata(-m.v) : plata(m.v)}</span></div>`).join('');
  $('e-barras').querySelectorAll('.b-fila').forEach((el, i) => tipOn(el, `<b>${modos[i].k}</b><br>${modos[i].d}`));

  const parado = prods.slice().sort((a, b) => a.vendidas - b.vendidas)[0];
  const uParado = Math.round(entre(25, 70));
  const pesoN = Math.round(entre(3, 7));
  const pesoMonto = Math.round(pesoN * envProm * entre(0.28, 0.4) / 10) * 10;
  $('e-alertas').innerHTML = [
    li('bajo', `Tenés ${uParado} unidades de <b>${parado.nombre}</b> en Full hace más de 60 días. Guardarlas te cuesta ${plata(uParado * almac)} por mes.`),
    li('pierde', `En ${pesoN} envíos te cobraron por un peso mayor al de tu producto: ${plata(pesoMonto)} para reclamar. <button class="link" data-ir="mp">Ver cuáles</button>`),
  ].join('');

  // ---------- Publicidad ----------
  const conAds = prods.filter((p) => p.ads > 0);
  const factores = [0.4, 1.3, 0.65, 0.9, 0.5, 1.15, 0.75].sort(() => rnd() - 0.5);
  if (!factores.slice(0, conAds.length).some((f) => f > 1)) factores[0] = 1.3;
  const camp = conAds.map((p, i) => {
    const eq = (p.queda + p.partes.publicidad) / p.precio; // margen antes de pagar el anuncio
    const inv = p.partes.publicidad * p.vendidas;
    let acos = Math.max(0.03, eq * factores[i % factores.length]);
    let vAds = inv / acos;
    if (vAds > p.precio * p.vendidas * 0.85) { vAds = p.precio * p.vendidas * 0.85; acos = inv / vAds; }
    const neto = vAds * eq - inv;
    const cl = eq <= 0 || acos >= eq ? 'pierde' : acos > eq * 0.75 ? 'bajo' : 'bien';
    return { nombre: p.nombre, inv, vAds, acos, eq, neto, cl };
  });
  const tInv = camp.reduce((a, c) => a + c.inv, 0), tVen = camp.reduce((a, c) => a + c.vAds, 0), tNeto = camp.reduce((a, c) => a + c.neto, 0);
  $('a-inv').textContent = plata(tInv);
  $('a-ven').textContent = plata(tVen);
  $('a-ven-p').textContent = pct(tVen / ventas) + ' de todo lo que vendiste';
  $('a-acos').textContent = tVen ? pct(tInv / tVen) : '-';
  $('a-neto').textContent = plata(tNeto);
  const TX = { bien: 'Rinde', bajo: 'Al límite', pierde: 'Pierde plata' };
  $('a-tabla').innerHTML = camp.slice().sort((a, b) => a.neto - b.neto).map((c) => `<tr><td>${c.nombre}</td><td class="n">${plata(c.inv)}</td><td class="n">${plata(c.vAds)}</td>
    <td class="n">${pct(c.acos)}</td><td class="n">${c.eq > 0 ? pct(c.eq) : '-'}</td><td class="n ${c.neto < 0 ? 'neg' : ''}">${plata(c.neto)}</td><td>${est(c.cl, TX[c.cl])}</td></tr>`).join('');
  const escala = Math.max(...camp.map((c) => Math.max(c.acos, c.eq))) * 1.15 || 0.3;
  $('a-bullets').innerHTML = camp.map((c, i) => `<div class="bl-fila" role="listitem" tabindex="0" data-i="${i}">
      <span class="b-et">${c.nombre}</span>
      <span class="bl-pista"><span class="bl-barra bl-${c.cl}" style="width:${(c.acos / escala) * 100}%"></span>${c.eq > 0 ? `<span class="bl-meta" style="left:${(c.eq / escala) * 100}%"></span>` : ''}</span>
      <span class="b-val">${pct(c.acos)}</span>${est(c.cl, TX[c.cl])}</div>`).join('');
  $('a-bullets').querySelectorAll('.bl-fila').forEach((el) => { const c = camp[el.dataset.i]; tipOn(el, `<b>${c.nombre}</b><br>Gastás ${pct(c.acos)} en anuncios<br>Máximo sin perder: ${c.eq > 0 ? pct(c.eq) : 'el producto ya pierde sin anuncios'}`); });

  // ---------- Mercado Pago ----------
  const iibb = ventas * entre(0.02, 0.035);
  const nRecl = Math.round(entre(2, 5));
  const ret = Array.from({ length: nRecl }, () => prods[Math.floor(rnd() * prods.length)].precio).reduce((a, b) => a + b, 0);
  const dias = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  const hoy = new Date();
  const lib = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(hoy); d.setDate(hoy.getDate() + i);
    return { et: dias[d.getDay()] + ' ' + d.getDate(), v: (R.gana + sum.mercaderia) / 30 * entre(0.55, 1.45) * (d.getDay() === 0 ? 0.5 : 1) };
  });
  const tLib = lib.reduce((a, d) => a + d.v, 0);
  const disp = ventas * entre(0.05, 0.11);
  $('m-disp').textContent = plata(disp);
  $('m-lib').textContent = plata(tLib);
  $('m-ret').textContent = plata(ret);
  $('m-ret-p').textContent = `${nRecl} ventas con reclamo abierto: se libera cuando se resuelve`;
  $('m-imp').textContent = plata(iibb);
  const maxL = Math.max(...lib.map((d) => d.v));
  $('m-dias').innerHTML = lib.map((d, i) => `<div class="col" role="listitem" tabindex="0" data-i="${i}"><span class="col-pista"><span class="col-barra" style="height:${(d.v / maxL) * 100}%"></span></span><span class="col-et">${d.et}</span></div>`).join('');
  $('m-dias').querySelectorAll('.col').forEach((el) => { const d = lib[el.dataset.i]; tipOn(el, `<b>${d.et}</b><br>Se liberan ${plata(d.v)}`); });

  const pick = () => prods[Math.floor(rnd() * prods.length)];
  const devol = pick(), dup = pick();
  const recl = [
    { t: `Envíos cobrados por un peso mayor al real (${pesoN} ventas)`, d: `Ej.: venta ${nVenta()}, te cobraron 5 kg y el paquete pesa 1,8 kg`, v: pesoMonto },
    { t: 'Envío de vuelta cobrado en una devolución por error del comprador', d: `Venta ${nVenta()}, ${devol.nombre}`, v: Math.round(envProm) },
    { t: 'Comisión cobrada en una venta que se canceló', d: `Venta ${nVenta()}, ${dup.nombre}`, v: Math.round(dup.partes.comision + dup.partes.fijo) },
  ];
  const tRecl = recl.reduce((a, r) => a + r.v, 0);
  $('m-reclamos').innerHTML = recl.map((r) => `<li><span><b>${r.t}</b><small>${r.d}</small></span><span class="n">${plata(r.v)}</span></li>`).join('');
  $('m-reclamo-total').innerHTML = `Total para reclamar: <b>${plata(tRecl)}</b>`;

  const bonFlex = zonas.reduce((a, z) => a + z.paga * z.n, 0);
  const transf = ventas * entre(0.55, 0.7);
  const nOrd = Math.round(unid * 0.92);
  const mov = [
    ['Cobros de ventas', n0(nOrd), ventas, 'Lo que pagaron tus compradores'],
    ['Comisiones y cargo fijo', n0(unid), -(sum.comision + sum.fijo), 'Lo que cobra Mercado Libre por vender'],
    ['Cuotas sin interés', '-', -sum.cuotas, 'Costo de ofrecer cuotas'],
    ['IVA sobre los cargos', '-', -sum.impuestos, 'Crédito fiscal si sos responsable inscripto'],
    ['Envíos gratis', n0(uGrandes), -sum.envio, 'Lo que pagás del envío'],
    ['Bonificaciones de Flex', n0(nFlex), bonFlex, 'Lo que te paga Mercado Libre por llevar vos el paquete'],
    ['Depósito en Full', n0(nFull), -nFull * almac, 'Guardar tu stock en el depósito'],
    ['Publicidad', '-', -tInv, 'Product Ads'],
    ['Devoluciones', n0(Math.max(1, Math.round(unid * 0.015))), -sum.devol, 'Plata devuelta y envíos de vuelta'],
    ['Retenciones de Ingresos Brutos', '-', -iibb, 'Las podés descontar de lo que pagás de Ingresos Brutos'],
    ['Retenido por reclamos', n0(nRecl), -ret, 'Vuelve a tu cuenta si se resuelve a tu favor'],
    ['Transferencias a tu banco', n0(Math.round(entre(4, 12))), -transf, 'Lo que sacaste de la cuenta'],
  ];
  $('m-tabla').innerHTML = mov.map(([m, c, v, d]) => `<tr><td>${m}</td><td class="n">${c}</td><td class="n ${v < 0 ? '' : 'pos'}">${v > 0 ? '+' : ''}${plata(v)}</td><td class="gris">${d}</td></tr>`).join('');

  // ---------- Resumen: sumar lo que encontraron las otras secciones ----------
  const peor = camp.slice().sort((a, b) => a.neto - b.neto)[0];
  const extra = [li('pierde', `Hay <b>${plata(tRecl)}</b> que Mercado Libre te cobró de más y se puede reclamar. <button class="link" data-ir="mp">Ver en Mercado Pago</button>`)];
  if (peor && peor.neto < 0) extra.push(li('pierde', `La publicidad de <b>${peor.nombre}</b> te hizo perder ${plata(-peor.neto)} en el mes. <button class="link" data-ir="publicidad">Ver campañas</button>`));
  const zMala = zonas.find((z) => z.paga < z.cad);
  if (zMala) extra.push(li('bajo', `Con Flex en ${zMala.z.toLowerCase()} perdés ${plata(zMala.cad - zMala.paga)} por envío. <button class="link" data-ir="envios">Ver envíos</button>`));
  $('alertas').insertAdjacentHTML('afterbegin', extra.join(''));

  const inicio = location.hash.slice(1);
  if (tabs.some((b) => b.dataset.tab === inicio)) ir(inicio);
})();
