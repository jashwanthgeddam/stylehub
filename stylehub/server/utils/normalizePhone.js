const normalizePhone = (phone = '') => phone.trim().replace(/[^\d+]/g, '');

export default normalizePhone;
