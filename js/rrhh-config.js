'use strict';

window.RRHH_API_BASE_URL = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  ? `${window.location.origin}/rrhh`
  : 'https://api.cracotech.com/rrhh';
