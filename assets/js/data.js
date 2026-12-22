/* SolarSmart catalogue and calculator presets.
   Kept in step with lib/core.dart: same products, prices, appliances and package factors as the Flutter app.
   Icon keys are Material Symbols names (":fill" picks the filled style), resolved by icons.js. */
window.SS_DATA = (function () {
  var categories = [
    { name: 'Solar Panels', slug: 'solar-panels', tint: '#e7eef5', image: 'product-solar-panel', icon: 'solar_power:fill' },
    { name: 'Inverters', slug: 'inverters', tint: '#f0f2f1', image: 'product-inverter', icon: 'electrical_services:fill' },
    { name: 'Batteries', slug: 'batteries', tint: '#e8f5ec', image: 'product-battery', icon: 'battery_charging_full:fill' },
    { name: 'Controllers', slug: 'controllers', tint: '#f0f2f1', image: 'product-controller', icon: 'tune' },
    { name: 'Cables', slug: 'cables', tint: '#f0f2f1', image: 'product-accessories', icon: 'cable' },
    { name: 'Protection', slug: 'protection', tint: '#f0e9ff', image: 'product-controller', icon: 'health_and_safety:fill' },
    { name: 'Mounting', slug: 'mounting', tint: '#f0f2f1', image: 'product-accessories', icon: 'roofing:fill' },
    { name: 'Accessories', slug: 'accessories', tint: '#f0f2f1', image: 'product-accessories', icon: 'power:fill' },
    { name: 'Solar Lights', slug: 'solar-lights', tint: '#fff4c7', image: 'product-solar-light', icon: 'light:fill' },
    { name: 'Water Pumps', slug: 'water-pumps', tint: '#e4f7fa', image: 'product-water-pump', icon: 'water_drop:fill' },
    { name: 'Solar Appliances', slug: 'solar-appliances', tint: '#f0f2f1', image: 'product-appliance', icon: 'kitchen:fill' },
    { name: 'Monitoring', slug: 'monitoring', tint: '#f0f2f1', image: 'product-controller', icon: 'monitor_heart:fill' },
    { name: 'Solar Packages', slug: 'solar-packages', tint: '#f0f2f1', image: 'solar-package', icon: 'home_work:fill' }
  ];

  function product(id, slug, name, category, price, spec, extra) {
    var p = { id: id, slug: slug, name: name, category: category, price: price, spec: spec, oldPrice: null, rating: 4.8, warranty: '2 years', stock: 12, featured: false };
    for (var k in extra) p[k] = extra[k];
    return p;
  }

  var products = [
    product('p1', '550w-n-type-solar-panel', '550W N-Type Solar Panel', 'Solar Panels', 2350, '22.5% efficiency - Tier 1', { oldPrice: 2590, warranty: '25 years', stock: 34, featured: true }),
    product('p2', '450w-mono-solar-panel', '450W Mono Solar Panel', 'Solar Panels', 1850, '21% efficiency - Half-cell', { warranty: '25 years', stock: 48 }),
    product('p3', '3kva-hybrid-inverter', '3kVA Hybrid Inverter', 'Inverters', 6800, '24V - Dual MPPT - Wi-Fi', { oldPrice: 7200, warranty: '3 years', stock: 16, featured: true }),
    product('p4', '5kva-hybrid-inverter', '5kVA Hybrid Inverter', 'Inverters', 10950, '48V - 120A MPPT', { warranty: '5 years', stock: 9 }),
    product('p5', '2-56kwh-lifepo4-battery', '2.56kWh LiFePO4 Battery', 'Batteries', 12400, '25.6V 100Ah - 6000 cycles', { warranty: '5 years', stock: 14, featured: true }),
    product('p6', '5-12kwh-wall-battery', '5.12kWh Wall Battery', 'Batteries', 21900, '51.2V 100Ah - CAN/RS485', { oldPrice: 23500, warranty: '10 years', stock: 7 }),
    product('p7', '12v-200ah-gel-battery', '12V 200Ah Gel Battery', 'Batteries', 4450, 'Deep cycle - Maintenance free', { warranty: '18 months', stock: 21 }),
    product('p8', '80a-mppt-controller', '80A MPPT Controller', 'Controllers', 2950, '12/24/48V auto - LCD', { warranty: '2 years', stock: 18 }),
    product('p9', '40a-mppt-controller', '40A MPPT Controller', 'Controllers', 1550, '12/24V - Bluetooth ready', { warranty: '2 years', stock: 25 }),
    product('p10', '6mm-solar-cable-pair', '6mm² Solar Cable Pair', 'Cables', 760, '30m red/black - UV resistant', { warranty: '5 years', stock: 42 }),
    product('p11', 'dc-protection-box', 'DC Protection Box', 'Protection', 1350, '2-string - SPD - Isolator', { warranty: '2 years', stock: 19 }),
    product('p12', 'adjustable-roof-mount-kit', 'Adjustable Roof Mount Kit', 'Mounting', 2100, 'For 4 panels - Aluminium', { warranty: '10 years', stock: 11 }),
    product('p13', 'mc4-connector-set', 'MC4 Connector Set', 'Accessories', 180, '4 pairs - IP68', { warranty: '1 year', stock: 80 }),
    product('p14', 'solar-street-light-200w', 'Solar Street Light 200W', 'Solar Lights', 2850, 'Motion sensor - Dusk-to-dawn', { warranty: '2 years', stock: 23 }),
    product('p15', '1-5hp-solar-water-pump', '1.5HP Solar Water Pump', 'Water Pumps', 8950, 'DC brushless - 90m head', { warranty: '2 years', stock: 8 }),
    product('p16', '210l-solar-chest-freezer', '210L Solar Chest Freezer', 'Solar Appliances', 9800, 'DC compressor - Low energy', { warranty: '3 years', stock: 5 }),
    product('p17', 'smart-energy-monitor', 'Smart Energy Monitor', 'Monitoring', 1250, 'Wi-Fi - Live usage alerts', { warranty: '2 years', stock: 17 }),
    product('p18', '2kva-essential-home-kit', '2kVA Essential Home Kit', 'Solar Packages', 24500, 'Panels - Inverter - Battery', { warranty: '5 years', stock: 6, featured: true })
  ];

  function appliance(name, category, watts, icon, surge) {
    return { name: name, category: category, watts: watts, icon: icon, surge: surge || 1 };
  }

  var appliances = [
    appliance('LED bulb', 'Lighting', 10, 'lightbulb'),
    appliance('Security light', 'Lighting', 30, 'flood'),
    appliance('Television', 'Entertainment', 100, 'tv'),
    appliance('Decoder', 'Entertainment', 25, 'settings_input_antenna'),
    appliance('Sound system', 'Entertainment', 120, 'speaker'),
    appliance('Refrigerator', 'Kitchen', 150, 'kitchen', 3),
    appliance('Chest freezer', 'Kitchen', 180, 'ac_unit', 3),
    appliance('Microwave', 'Kitchen', 1200, 'microwave'),
    appliance('Electric kettle', 'Kitchen', 1800, 'coffee_maker'),
    appliance('Ceiling fan', 'Cooling', 70, 'air'),
    appliance('Air conditioner', 'Cooling', 1200, 'ac_unit', 2.5),
    appliance('Washing machine', 'Laundry', 500, 'local_laundry_service', 2),
    appliance('Electric iron', 'Laundry', 1200, 'iron'),
    appliance('Laptop', 'Office', 65, 'laptop'),
    appliance('Desktop computer', 'Office', 250, 'computer'),
    appliance('Wi-Fi router', 'Office', 15, 'router'),
    appliance('CCTV camera', 'Security', 12, 'videocam'),
    appliance('Mobile phone', 'Personal', 10, 'phone_android'),
    appliance('Water pump', 'Commercial', 750, 'water', 3),
    appliance('Hair dryer', 'Commercial', 1500, 'air')
  ];

  /* The starting energy profile from AppState.loads in lib/core.dart. */
  var defaultLoads = [
    { name: 'LED bulb', quantity: 6, hours: 6, nightShare: 0.7 },
    { name: 'Television', quantity: 1, hours: 5, nightShare: 0.6 },
    { name: 'Refrigerator', quantity: 1, hours: 10, nightShare: 0.55 },
    { name: 'Ceiling fan', quantity: 2, hours: 8, nightShare: 0.65 }
  ];

  var packages = [
    { name: 'Economy', tagline: 'Essentials first', factor: 0.78, color: '#3b6e8f', btn: 'btn--steel', features: ['Essential loads', 'Gel battery', 'Expandable design'] },
    { name: 'Standard', tagline: 'Best value', factor: 1, color: '#168a45', btn: '', features: ['All selected loads', 'LiFePO4 storage', 'Hybrid-ready'] },
    { name: 'Premium', tagline: 'Maximum confidence', factor: 1.34, color: '#071a33', btn: 'btn--navy', features: ['Longer autonomy', 'Smart monitoring', 'Priority installation'] }
  ];

  var regions = ['Greater Accra', 'Ashanti', 'Western', 'Central', 'Eastern', 'Volta', 'Northern', 'Upper East', 'Upper West', 'Bono', 'Ahafo', 'Oti', 'Savannah', 'North East', 'Western North'];
  var properties = ['Single room', 'Apartment', '2-bedroom house', '3-bedroom house', '4-bedroom house', 'Shop', 'Office', 'School', 'Clinic', 'Church', 'Farm'];

  /* Demo account history shown on the orders and tracking pages. */
  var demoOrders = [
    {
      ref: 'SSG-240718', status: 'In transit', color: '#168a45', items: '3kVA Hybrid Inverter + 2 items', total: 18460,
      steps: [
        { done: true, title: 'Order confirmed', sub: 'Payment received - Tue 09:18' },
        { done: true, title: 'Packed and quality checked', sub: 'Tema warehouse - Tue 15:42' },
        { done: true, title: 'On the way', sub: 'Driver: Kofi A. - Wed 08:10' },
        { done: false, title: 'Delivered', sub: 'Estimated today, 12:00-16:00' }
      ]
    },
    {
      ref: 'SSG-230941', status: 'Delivered', color: '#52708f', items: '450W Mono Solar Panel x 2', total: 3700,
      steps: [
        { done: true, title: 'Order confirmed', sub: 'Payment received - Mon 11:02' },
        { done: true, title: 'Packed and quality checked', sub: 'Tema warehouse - Mon 16:20' },
        { done: true, title: 'On the way', sub: 'Driver: Ama O. - Tue 07:45' },
        { done: true, title: 'Delivered', sub: 'Signed by Kwame M. - Tue 13:10' }
      ]
    }
  ];

  /* The shop's WhatsApp number in international form, digits only. Orders, quotes, bookings and support open a chat with it. */
  var contact = { whatsapp: '233249476705' };

  return {
    contact: contact,
    categories: categories,
    products: products,
    appliances: appliances,
    defaultLoads: defaultLoads,
    packages: packages,
    regions: regions,
    properties: properties,
    demoOrders: demoOrders,
    user: { first: 'Kwame', initials: 'KM', place: 'Accra' }
  };
}());
