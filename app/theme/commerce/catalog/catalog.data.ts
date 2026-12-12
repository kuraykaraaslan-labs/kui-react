import type {
  ProductCertification,
  ProductDocument,
  ProductKeyFact,
  ProductLifecycle,
  ProductOrderCode,
  ProductSpecGroup,
} from '@/modules/domains/commerce/types';

/**
 * Sample data for the B2B / industrial catalogue product page (/theme/commerce/catalog/[slug]): a hardware maker's
 * product with key facts, grouped specifications, documents, order codes, certifications and related use cases. The
 * product and its numbers are invented for the demo.
 */
export type CatalogProduct = {
  slug: string;
  name: string;
  model: string;
  category: { label: string; href: string };
  lifecycle: ProductLifecycle;
  summary: string;
  images: { src: string; alt: string }[];
  keyFacts: ProductKeyFact[];
  overview: string[];
  features: { title: string; text: string }[];
  specs: ProductSpecGroup[];
  documents: ProductDocument[];
  /** The product's online documentation (its page on the maker's docs site): a Documentation button beside the quote buttons. */
  docsUrl?: string;
  orderColumns: { id: string; label: string }[];
  orderCodes: ProductOrderCode[];
  certifications: ProductCertification[];
  useCases: { title: string; text: string; href: string }[];
  accessories: { name: string; code: string; href: string }[];
  warranty: string;
  leadTime: string;
};

export const CATALOG_PRODUCTS: CatalogProduct[] = [
  {
    slug: 'eg-4210-industrial-4g-iot-gateway',
    name: 'EG-4210 Industrial 4G IoT Gateway',
    model: 'EG-4210',
    category: { label: 'IoT gateways', href: '/theme/commerce/products' },
    lifecycle: 'ACTIVE',
    summary:
      'Collects data from Modbus RTU/TCP field devices and sends it over 4G LTE to any MQTT or HTTP platform. Built for cabinets: DIN rail, 9–36 V DC, −40 to +85 °C.',
    images: [
      { src: '/samples/commerce/gateway-front.svg', alt: 'EG-4210 gateway, front view with Ethernet ports, serial terminal and status LEDs' },
      { src: '/samples/commerce/gateway-top.svg', alt: 'EG-4210 gateway seen from above' },
      { src: '/samples/commerce/gateway-ports.svg', alt: 'EG-4210 connectors: LAN, WAN, SIM and the RS485 / RS232 / digital input terminal' },
    ],
    keyFacts: [
      { label: 'Cellular', value: '4G LTE Cat-1, 2G fallback' },
      { label: 'Serial', value: 'RS485 + RS232' },
      { label: 'Protocols', value: 'Modbus, MQTT, HTTP' },
      { label: 'Operating temp.', value: '−40 to +85 °C' },
    ],
    overview: [
      'The EG-4210 sits next to the PLC or meter in a field cabinet. It polls Modbus devices on its serial and Ethernet ports, buffers the readings when the network drops, and publishes them to your platform over a secure 4G connection.',
      'Everything is set up in the built-in web interface or remotely from the cloud: polling lists, MQTT topics, alarms on thresholds, firmware updates. No programming is needed for a standard Modbus-to-MQTT job.',
    ],
    features: [
      { title: 'Field protocols to cloud', text: 'Modbus RTU and TCP master, data mapped to MQTT or HTTP JSON in a few clicks.' },
      { title: 'Never loses a reading', text: '16 MB store-and-forward buffer keeps data during network outages and sends it in order.' },
      { title: 'Secure by default', text: 'TLS 1.3, IPsec and OpenVPN tunnels, signed firmware, per-user access.' },
      { title: 'Remote management', text: 'Configuration, logs and firmware updates over the air, one device or a whole fleet.' },
      { title: 'Made for cabinets', text: 'DIN rail or wall mount, 9–36 V DC with reverse polarity protection.' },
      { title: 'Digital inputs', text: 'Two dry-contact inputs for door, flood or pump status without an extra I/O module.' },
    ],
    specs: [
      {
        title: 'Cellular',
        rows: [
          { label: 'Technology', value: 'LTE Cat-1, GSM/GPRS fallback' },
          { label: 'Bands', value: 'LTE FDD B1/B3/B5/B7/B8/B20/B28', hint: 'Regional band sets on request' },
          { label: 'Speed', value: '10 Mbps down / 5 Mbps up' },
          { label: 'SIM', value: '1 × nano-SIM, eSIM option' },
          { label: 'Antenna', value: '2 × SMA female (main, diversity)' },
        ],
      },
      {
        title: 'Interfaces',
        rows: [
          { label: 'Ethernet', value: '2 × 10/100 Mbps RJ45 (1 WAN/LAN, 1 LAN)' },
          { label: 'Serial', value: '1 × RS485, 1 × RS232 (terminal block)' },
          { label: 'Digital inputs', value: '2 × dry contact' },
          { label: 'USB', value: '1 × USB-C (service)' },
          { label: 'LEDs', value: 'Power, network, signal, serial' },
        ],
      },
      {
        title: 'Software and protocols',
        rows: [
          { label: 'Field protocols', value: 'Modbus RTU master, Modbus TCP master/slave' },
          { label: 'Cloud protocols', value: 'MQTT 3.1.1/5, HTTP(S) REST' },
          { label: 'Security', value: 'TLS 1.3, IPsec, OpenVPN, firewall, signed firmware' },
          { label: 'Management', value: 'Web interface, remote cloud management, SNMP v3' },
        ],
      },
      {
        title: 'Power',
        rows: [
          { label: 'Input', value: '9–36 V DC, reverse polarity protection' },
          { label: 'Consumption', value: '1.8 W typical, 4 W maximum' },
        ],
      },
      {
        title: 'Environment and housing',
        rows: [
          { label: 'Operating temperature', value: '−40 to +85 °C' },
          { label: 'Humidity', value: '5–95 % non-condensing' },
          { label: 'Protection', value: 'IP30' },
          { label: 'Housing', value: 'Aluminium, DIN rail or wall mount' },
          { label: 'Dimensions', value: '105 × 82 × 30 mm' },
          { label: 'Weight', value: '240 g' },
        ],
      },
    ],
    documents: [
      { id: 'ds', kind: 'DATASHEET', title: 'EG-4210 datasheet', href: '#', format: 'PDF', size: '1.2 MB', version: '1.4', language: 'EN', updated: '2026-10-02' },
      { id: 'ds-tr', kind: 'DATASHEET', title: 'EG-4210 datasheet (Turkish)', href: '#', format: 'PDF', size: '1.3 MB', version: '1.4', language: 'TR', updated: '2026-10-02' },
      { id: 'qsg', kind: 'QUICK_START', title: 'Quick start guide', href: '#', format: 'PDF', size: '640 KB', language: 'EN', updated: '2026-06-18' },
      { id: 'um', kind: 'MANUAL', title: 'User manual', href: '#', format: 'PDF', size: '6.8 MB', version: '2.1', language: 'EN', updated: '2026-09-11' },
      { id: 'fw', kind: 'FIRMWARE', title: 'Firmware 3.2.0 and release notes', href: '#', format: 'ZIP', size: '18 MB', version: '3.2.0', updated: '2026-11-20' },
      { id: 'tool', kind: 'SOFTWARE', title: 'Configuration tool for Windows', href: '#', format: 'EXE', size: '42 MB', version: '1.9', updated: '2026-08-30' },
      { id: 'dwg', kind: 'DRAWING', title: 'Dimension drawing and 3D model', href: '#', format: 'STEP, PDF', size: '3.1 MB', updated: '2026-03-04' },
      { id: 'doc', kind: 'CERTIFICATE', title: 'EU declaration of conformity', href: '#', format: 'PDF', size: '210 KB', updated: '2026-02-12' },
    ],
    orderColumns: [
      { id: 'cellular', label: 'Cellular' },
      { id: 'serial', label: 'Serial' },
      { id: 'wifi', label: 'Wi-Fi' },
      { id: 'gnss', label: 'GNSS' },
    ],
    orderCodes: [
      { code: 'EG-4210-L1-R', description: 'Standard', attributes: { cellular: 'LTE Cat-1 EU', serial: 'RS485 + RS232', wifi: '—', gnss: '—' } },
      { code: 'EG-4210-L1-RW', description: 'With Wi-Fi', attributes: { cellular: 'LTE Cat-1 EU', serial: 'RS485 + RS232', wifi: '2.4 GHz', gnss: '—' } },
      { code: 'EG-4210-L1-RG', description: 'With GNSS', attributes: { cellular: 'LTE Cat-1 EU', serial: 'RS485 + RS232', wifi: '—', gnss: 'GPS, GLONASS' } },
      { code: 'EG-4200-L1-R', description: 'Previous model', attributes: { cellular: 'LTE Cat-1 EU', serial: 'RS485', wifi: '—', gnss: '—' }, lifecycle: 'NRND' },
    ],
    certifications: [
      { id: 'ce', mark: 'CE', name: 'CE marking', scope: 'RED 2014/53/EU, EMC, LVD', issuer: 'Notified body 0678', issued: '2026-02-12', href: '#' },
      { id: 'rohs', mark: 'RoHS', name: 'RoHS 3', scope: 'EU 2015/863', issued: '2026-02-12', href: '#' },
      { id: 'reach', mark: 'REACH', name: 'REACH', scope: 'EC 1907/2006', issued: '2026-02-12' },
      { id: 'ukca', mark: 'UKCA', name: 'UKCA', scope: 'Radio Equipment Regulations 2017', issued: '2026-04-01', href: '#' },
    ],
    useCases: [
      { title: 'Remote meter reading', text: 'Electricity and water meters read over Modbus and sent hourly.', href: '#' },
      { title: 'Pump station monitoring', text: 'Levels, pump status and alarms from unmanned stations.', href: '#' },
      { title: 'Cold chain monitoring', text: 'Temperature loggers in cold rooms and trucks, with alarms.', href: '#' },
    ],
    accessories: [
      { name: '4G LTE magnetic antenna, 3 m', code: 'ANT-LTE-M3', href: '#' },
      { name: 'DIN rail power supply 24 V, 30 W', code: 'PSU-24-30', href: '#' },
      { name: 'Wall mounting kit', code: 'KIT-WALL-42', href: '#' },
    ],
    warranty: '2-year warranty',
    leadTime: 'Ships in 5 working days',
    docsUrl: 'https://docs.example.com/gateways/eg-4210/overview',
  },
];
