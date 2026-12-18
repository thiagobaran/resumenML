(() => {
  const q = new URLSearchParams(location.search);
  const empresa = (q.get('empresa') || 'Tu negocio').slice(0, 40);
  const rubro = RUBROS[q.get('rubro')] ? q.get('rubro') : 'tecno';
  const $ = (id) => document.getElementById(id);
  const plata = (n) => (n < 0 ? '-$' : '$') + Math.round(Math.abs(n)).toLocaleString('es-AR');
  const pct = (n) => (n * 100).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + '%';
  const C = CARGOS;

  $('marca').textContent = empresa;
  document.title = 'Cuánto le queda de verdad a ' + empresa;
  const meses = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const hoy = new Date(); $('mes').textContent = meses[(hoy.getMonth() + 11) % 12];

  // Una venta: qué se descuenta y qué queda
  function venta(p, prod, o = {}) {
    const premium = o.cuotas ?? prod.premium;
    const ads = o.ads ?? prod.ads > 0;
    const comision = p * (premium ? C.comisionPremium : C.comisionClasica);
    const cuotas = premium ? p * C.cuotas : 0;
    const fijo = p >= C.limiteFijo ? 0 : p < 12000 ? C.fijoHasta12k : C.fijoHasta33k;
    const envio = p >= C.limiteFijo ? (prod.envio || 7800) : 0;
    const impuestos = (comision + cuotas + fijo) * C.ivaSobreCargos + p * C.percepciones;
    const publicidad = ads ? (prod.ads || Math.round(p * 0.04)) : 0;
    const devol = p * prod.devol * 0.5;
    const partes = { mercaderia: prod.costo, comision, cuotas, envio, impuestos, publicidad, fijo, devol };
    const total = Object.values(partes).reduce((a, b) => a + b, 0);
    return { partes, queda: p - total, margen: (p - total) / p };
  }
  const NOMBRES = { mercaderia: 'Mercadería', comision: 'Comisión de Mercado Libre', cuotas: 'Cuotas sin interés', envio: 'Envío gratis', impuestos: 'IVA de los cargos', publicidad: 'Publicidad', fijo: 'Cargo fijo por unidad', devol: 'Devoluciones' };

  const prods = RUBROS[rubro].map(([nombre, precio, vendidas, costo, premium, ads, envio, devol]) => {
    const prod = { nombre, precio, vendidas, costo, premium, ads, envio, devol };
    const v = venta(precio, prod);
    return Object.assign(prod, v, { totalMes: v.queda * vendidas });
  });

  // Totales del mes
  const ventas = prods.reduce((a, p) => a + p.precio * p.vendidas, 0);
  const unid = prods.reduce((a, p) => a + p.vendidas, 0);
  const sum = {}; Object.keys(NOMBRES).forEach((k) => (sum[k] = prods.reduce((a, p) => a + p.partes[k] * p.vendidas, 0)));
  const gana = prods.reduce((a, p) => a + p.totalMes, 0);
  const cargos = ventas - gana - sum.mercaderia;
  $('t-ventas').textContent = plata(ventas);
  $('t-unid').textContent = unid.toLocaleString('es-AR') + ' unidades';
  $('t-costos').textContent = plata(cargos);
  $('t-costos-p').textContent = pct(cargos / ventas) + ' de lo vendido, sin contar la mercadería';
  $('t-gana').textContent = plata(gana);
  $('t-gana-p').textContent = pct(gana / ventas) + ' de lo vendido';

  // Barras: de cada $100
  const tip = $('tip');
  function mostrarTip(e, html) { tip.innerHTML = html; tip.hidden = false; mover(e); }
  function mover(e) { const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8); tip.style.left = x + 'px'; tip.style.top = e.clientY + 14 + 'px'; }
  const filasB = Object.keys(NOMBRES).map((k) => ({ k, nombre: NOMBRES[k], monto: sum[k] })).filter((f) => f.monto > 0).sort((a, b) => b.monto - a.monto);
  filasB.push({ k: 'queda', nombre: 'Te queda', monto: gana });
  const maxB = Math.max(...filasB.map((f) => f.monto));
  $('barras').innerHTML = filasB.map((f) => `
    <div class="b-fila${f.k === 'queda' ? ' b-queda' : ''}" role="listitem" data-k="${f.k}" tabindex="0">
      <span class="b-et">${f.nombre}</span>
      <span class="b-pista"><span class="b-barra" style="width:${Math.max(1, (f.monto / maxB) * 100)}%"></span></span>
      <span class="b-val">$${(f.monto / ventas * 100).toLocaleString('es-AR', { maximumFractionDigits: 1 })}</span>
    </div>`).join('');
  $('barras').querySelectorAll('.b-fila').forEach((el) => {
    const f = filasB.find((x) => x.k === el.dataset.k);
    const html = `<b>${f.nombre}</b><br>${plata(f.monto)} en el mes`;
    el.addEventListener('mousemove', (e) => mostrarTip(e, html));
    el.addEventListener('mouseleave', () => (tip.hidden = true));
  });

  // Estado de cada producto
  const estado = (m) => (m < 0 ? ['pierde', '▼', 'Te da pérdida'] : m < 0.08 ? ['bajo', '!', 'Margen muy bajo'] : ['bien', '✓', 'Deja plata']);

  // Tabla
  let sel = prods.slice().sort((a, b) => a.margen - b.margen)[0];
  function tabla() {
    const o = $('orden').value;
    const lista = prods.slice().sort((a, b) => (o === 'margen' ? a.margen - b.margen : o === 'vendidas' ? b.vendidas - a.vendidas : a.totalMes - b.totalMes));
    $('tabla').innerHTML = lista.map((p) => {
      const [cl, ic, tx] = estado(p.margen);
      return `<tr data-n="${p.nombre}" class="${p === sel ? 'sel' : ''}" tabindex="0">
        <td>${p.nombre}</td><td class="n">${p.vendidas.toLocaleString('es-AR')}</td><td class="n">${plata(p.precio)}</td>
        <td class="n ${p.queda < 0 ? 'neg' : ''}">${plata(p.queda)}</td><td class="n ${p.queda < 0 ? 'neg' : ''}">${pct(p.margen)}</td>
        <td class="n ${p.totalMes < 0 ? 'neg' : ''}">${plata(p.totalMes)}</td>
        <td><span class="est est-${cl}"><span aria-hidden="true">${ic}</span> ${tx}</span></td></tr>`;
    }).join('');
    $('tabla').querySelectorAll('tr').forEach((tr) => {
      const ir = () => { sel = prods.find((p) => p.nombre === tr.dataset.n); tabla(); detalle(true); };
      tr.addEventListener('click', ir);
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ir(); } });
    });
  }
  $('orden').addEventListener('change', tabla);

  // Detalle y simulador
  function precioMinimo(prod, o) {
    let lo = 500, hi = prod.precio * 4;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; venta(m, prod, o).queda < 0 ? (lo = m) : (hi = m); }
    return Math.ceil(hi / 100) * 100;
  }
  function detalle(reset) {
    const p = sel;
    if (reset) {
      $('s-precio').value = p.precio; $('s-cuotas').checked = p.premium; $('s-ads').checked = p.ads > 0;
      $('s-rango').min = Math.round(p.precio * 0.6); $('s-rango').max = Math.round(p.precio * 1.6); $('s-rango').step = 100; $('s-rango').value = p.precio;
    }
    const precio = Math.max(1000, Number($('s-precio').value) || p.precio);
    const o = { cuotas: $('s-cuotas').checked, ads: $('s-ads').checked };
    const v = venta(precio, p, o);
    $('d-tit').textContent = 'Una venta: ' + p.nombre;
    $('d-nota').textContent = 'A ' + plata(precio) + ', así se reparte cada venta:';
    const filas = Object.keys(NOMBRES).filter((k) => v.partes[k] > 0).map((k) => [NOMBRES[k], -v.partes[k]]);
    $('d-filas').innerHTML = `<div class="f-fila f-total"><span>Precio de venta</span><span>${plata(precio)}</span></div>` +
      filas.map(([n, m]) => `<div class="f-fila"><span>${n}</span><span>${plata(m)}</span></div>`).join('') +
      `<div class="f-fila f-queda ${v.queda < 0 ? 'f-neg' : ''}"><span>Te queda</span><span>${plata(v.queda)} <small>(${pct(v.margen)})</small></span></div>`;
    const min = precioMinimo(p, o);
    const dif = (v.queda - p.queda) * p.vendidas;
    let txt = `Para no perder plata con esta configuración, el precio mínimo es <b>${plata(min)}</b>.`;
    if (precio !== p.precio || o.cuotas !== p.premium || o.ads !== p.ads > 0) txt += ` Con las mismas ventas del mes, serían <b>${dif >= 0 ? plata(dif) + ' más' : plata(-dif) + ' menos'}</b>.`;
    $('s-res').innerHTML = txt;
  }
  $('s-precio').addEventListener('input', () => { $('s-rango').value = $('s-precio').value; detalle(); });
  $('s-rango').addEventListener('input', () => { $('s-precio').value = $('s-rango').value; detalle(); });
  $('s-cuotas').addEventListener('change', () => detalle());
  $('s-ads').addEventListener('change', () => detalle());

  // Alertas
  const pierden = prods.filter((p) => p.queda < 0);
  const bajos = prods.filter((p) => p.queda >= 0 && p.margen < 0.08);
  const al = [];
  if (pierden.length) al.push(['pierde', `${pierden.length === 1 ? 'Un producto te da' : pierden.length + ' productos te dan'} pérdida: ${pierden.map((p) => p.nombre).join(', ')}. En el mes se llevaron ${plata(-pierden.reduce((a, p) => a + p.totalMes, 0))}.`]);
  const peorCuotas = prods.filter((p) => p.premium).sort((a, b) => b.partes.cuotas * b.vendidas - a.partes.cuotas * a.vendidas)[0];
  if (peorCuotas) al.push(['bajo', `Las cuotas sin interés de ${peorCuotas.nombre} te costaron ${plata(peorCuotas.partes.cuotas * peorCuotas.vendidas)} en el mes. Vale la pena probar si se vende igual sin cuotas.`]);
  if (bajos.length) al.push(['bajo', `${bajos.length === 1 ? bajos[0].nombre + ' deja' : bajos.length + ' productos dejan'} menos de $8 cada $100. Con un aumento chico pasan a dejar plata de verdad.`]);
  const mejor = prods.slice().sort((a, b) => b.totalMes - a.totalMes)[0];
  al.push(['bien', `${mejor.nombre} es el que más te dejó: ${plata(mejor.totalMes)} en el mes, ${pct(mejor.margen)} de cada venta.`]);
  $('alertas').innerHTML = al.map(([cl, t]) => `<li class="al al-${cl}"><span class="est est-${cl}" aria-hidden="true">${estado(cl === 'pierde' ? -1 : cl === 'bajo' ? 0.01 : 1)[1]}</span><span>${t}</span></li>`).join('');

  tabla(); detalle(true);
  window.RML = { empresa, rubro, prods, venta, plata, pct, ventas, unid, sum, gana, cargos, estado, C, mostrarTip, ocultarTip: () => (tip.hidden = true) };
})();
