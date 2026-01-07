import axios from 'axios';

// Asegura que Laravel entienda la solicitud
axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';

// Envía cookies con cada request (incluye XSRF-TOKEN)
axios.defaults.withCredentials = true;

// Exporta instancia global
export default axios;
    