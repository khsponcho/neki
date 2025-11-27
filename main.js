let comprobanteBlob = null;
let movimientosBlob = null;
let lastRequestTime = 0;
const REQUEST_COOLDOWN = 2000;

function showError(tipo, message) {
    const errorDiv = tipo === 'normal' ? document.getElementById('errorNormal') : document.getElementById('errorQr');
    errorDiv.textContent = message;
    errorDiv.classList.add('active');
}

async function generarComprobante(tipo) {
    const now = Date.now();
    if (now - lastRequestTime < REQUEST_COOLDOWN) {
        const timeLeft = Math.ceil((REQUEST_COOLDOWN - (now - lastRequestTime)) / 1000);
        showError(tipo, `Espera ${timeLeft} segundos antes de hacer otra solicitud`);
        return;
    }

    const loading = document.getElementById('loading');
    const resultArea = document.getElementById('resultArea');
    const errorDiv = tipo === 'normal' ? document.getElementById('errorNormal') : document.getElementById('errorQr');
    const submitBtn = tipo === 'normal' ? document.getElementById('normalBtn') : document.getElementById('qrBtn');

    errorDiv.classList.remove('active');
    loading.classList.add('active');
    resultArea.classList.remove('active');
    submitBtn.disabled = true;

    try {
        let data;
        if (tipo === 'normal') {
            data = {
                tipo: 'normal',
                nombre: document.getElementById('nombre').value,
                numero: document.getElementById('numero').value,
                cuanto: parseFloat(document.getElementById('cuanto').value)
            };
        } else {
            data = {
                tipo: 'qr',
                nombre: document.getElementById('nombreQr').value,
                cuanto: parseFloat(document.getElementById('cuantoQr').value)
            };
        }

        const response = await fetch('/api/generar-comprobante', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al generar comprobante');
        }

        const result = await response.json();
        lastRequestTime = Date.now();

        const comprobanteResponse = await fetch(result.comprobante_data);
        comprobanteBlob = await comprobanteResponse.blob();
        const comprobanteUrl = URL.createObjectURL(comprobanteBlob);
        document.getElementById('comprobanteImg').src = comprobanteUrl;

        const movimientosResponse = await fetch(result.movimientos_data);
        movimientosBlob = await movimientosResponse.blob();
        const movimientosUrl = URL.createObjectURL(movimientosBlob);
        document.getElementById('movimientosImg').src = movimientosUrl;

        document.getElementById('downloadComprobante').onclick = (e) => {
            e.preventDefault();
            descargarBlob(comprobanteBlob, `comprobante_${result.referencia}.png`);
        };

        document.getElementById('downloadMovimientos').onclick = (e) => {
            e.preventDefault();
            descargarBlob(movimientosBlob, `movimientos_${result.referencia}.png`);
        };

        loading.classList.remove('active');
        resultArea.classList.add('active');

    } catch (error) {
        loading.classList.remove('active');
        errorDiv.textContent = 'Error: ' + error.message;
        errorDiv.classList.add('active');
    } finally {
        submitBtn.disabled = false;
    }
}

function descargarBlob(blob, filename) {
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
}

document.getElementById('normalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    generarComprobante('normal');
});
document.getElementById('qrForm').addEventListener('submit', (e) => {
    e.preventDefault();
    generarComprobante('qr');
});

document.getElementById('numero').addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/g, '');
});

document.addEventListener('contextmenu', function(e) { e.preventDefault(); });
document.addEventListener('keydown', function(e) {
    if (e.ctrlKey && ['s','S','a','A','c','C','v','V','x','X','z','Z','y','Y'].includes(e.key)) {
        e.preventDefault();
    }
    if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && e.key === 'I')) {
        e.preventDefault();
    }
});
document.addEventListener('selectstart', function(e) { e.preventDefault(); });
document.addEventListener('dragstart', function(e) { e.preventDefault(); });
