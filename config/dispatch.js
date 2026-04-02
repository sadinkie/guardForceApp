export const DISPATCH_CONTACT = {
  name: 'CE Guard Force Dispatch',
  phone: '10111',
  sms: '10111',
  whatsapp: '',
  defaultMethod: 'call',
};

export const getDispatchUrl = (method = DISPATCH_CONTACT.defaultMethod, message = '') => {
  switch (method) {
    case 'sms':
      return `sms:${DISPATCH_CONTACT.sms}?body=${encodeURIComponent(message)}`;
    case 'whatsapp':
      if (!DISPATCH_CONTACT.whatsapp) {
        return null;
      }
      return `whatsapp://send?phone=${DISPATCH_CONTACT.whatsapp}&text=${encodeURIComponent(message)}`;
    case 'call':
    default:
      return `tel:${DISPATCH_CONTACT.phone}`;
  }
};
