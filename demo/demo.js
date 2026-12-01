const materialDetails = {
  light: { name: 'Luz', number: '01', description: 'Halo cálido y brillo dorado.' },
  fire: { name: 'Fuego', number: '02', description: 'Destellos ámbar y borde de brasa.' },
  water: { name: 'Agua', number: '03', description: 'Flujo azul y reflejos cian.' },
  ice: { name: 'Hielo', number: '04', description: 'Facetas frías y brillo preciso.' },
  electric: { name: 'Electricidad', number: '05', description: 'Pulsos violetas y chispas azules.' },
  nature: { name: 'Naturaleza', number: '06', description: 'Luz verde de ritmo pausado.' },
  metal: { name: 'Metal', number: '07', description: 'Reflejo plateado de giro lento.' },
};
const loaders = new Set(['ring', 'dots', 'bar']);
const preview = document.querySelector('#preview');
const materialName = document.querySelector('#material-name');
const materialCount = document.querySelector('#material-count');
const materialDescription = document.querySelector('#material-description');
const sampleLoader = document.querySelector('#sample-loader');
const loaderChoice = document.querySelector('#loader-choice');
const edgeToggle = document.querySelector('#edge-toggle');
const shadowToggle = document.querySelector('#shadow-toggle');
const motionToggle = document.querySelector('#motion-toggle');
const codeSnippet = document.querySelector('#code-snippet');
const copyFeedback = document.querySelector('#copy-feedback');
const actionButton = document.querySelector('#preview-action');
const actionStatus = document.querySelector('#action-status');
let actionTimer;
let pressTimer;

function currentControls() {
  return {
    material: document.querySelector('input[name="material"]:checked').value,
    loader: loaderChoice.value,
    edge: edgeToggle.checked,
    shadow: shadowToggle.checked,
    motion: motionToggle.checked,
  };
}

function syncFromUrl() {
  const params = new URLSearchParams(location.search);
  const material = params.get('material');
  const loader = params.get('loader');
  const radio = document.querySelector(`input[name="material"][value="${Object.hasOwn(materialDetails, material) ? material : 'light'}"]`);
  radio.checked = true;
  loaderChoice.value = loaders.has(loader) ? loader : 'ring';
  edgeToggle.checked = params.get('edge') !== 'off';
  shadowToggle.checked = params.get('shadow') !== 'off';
  motionToggle.checked = params.get('motion') !== 'off';
  render();
}

function setStatus(state, message) {
  actionStatus.dataset.state = state;
  actionStatus.textContent = message;
  actionButton.disabled = state === 'loading';
}

function render() {
  clearTimeout(actionTimer);
  clearTimeout(pressTimer);
  actionButton.classList.remove('is-pressed');
  setStatus('ready', 'Listo para probar.');
  const settings = currentControls();
  const details = materialDetails[settings.material];
  preview.dataset.material = settings.material;
  preview.dataset.edge = settings.edge ? 'on' : 'off';
  preview.dataset.shadow = settings.shadow ? 'on' : 'off';
  preview.dataset.motion = settings.motion ? 'on' : 'off';
  materialName.textContent = details.name;
  materialCount.textContent = `${details.number} / 07`;
  materialDescription.textContent = details.description;
  sampleLoader.className = `matter-loader matter-loader--${settings.loader}`;
  codeSnippet.textContent = `<link rel="stylesheet" href="./effects.css">\n\n<div class="matter" data-material="${settings.material}" data-edge="${preview.dataset.edge}" data-shadow="${preview.dataset.shadow}" data-motion="${preview.dataset.motion}">\n  <button class="matter-surface matter-button" type="button"><span>Continuar</span></button>\n  <span class="matter-loader matter-loader--${settings.loader}" aria-hidden="true"></span>\n  <span class="sr-only" role="status">Cargando</span>\n</div>`;
  document.title = `${details.name} · Material Effects`;
}

function updateUrl() {
  const settings = currentControls();
  const params = new URLSearchParams();
  params.set('material', settings.material);
  params.set('loader', settings.loader);
  if (!settings.edge) params.set('edge', 'off');
  if (!settings.shadow) params.set('shadow', 'off');
  if (!settings.motion) params.set('motion', 'off');
  history.pushState(null, '', `${location.pathname}?${params}`);
  render();
}

document.querySelectorAll('input[name="material"], #loader-choice, #edge-toggle, #shadow-toggle, #motion-toggle').forEach((control) => {
  control.addEventListener('change', updateUrl);
});

actionButton.addEventListener('click', () => {
  actionButton.classList.add('is-pressed');
  pressTimer = setTimeout(() => actionButton.classList.remove('is-pressed'), 300);
  setStatus('loading', 'Carga simulada en curso…');
  actionTimer = setTimeout(() => setStatus('complete', 'Acción simulada completada.'), 1400);
});

document.querySelector('#simulate-error').addEventListener('click', () => {
  clearTimeout(actionTimer);
  setStatus('error', 'Error simulado. Prueba de nuevo con el botón principal.');
});

document.querySelector('#copy-code').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(codeSnippet.textContent);
    copyFeedback.textContent = 'Código copiado.';
  } catch {
    copyFeedback.textContent = 'No se pudo copiar. Selecciona el código manualmente.';
  }
});

window.addEventListener('popstate', syncFromUrl);
syncFromUrl();
