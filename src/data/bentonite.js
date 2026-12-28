// Bentonite types shown in the "Change type" card. UI only: these values are not sent to the models.
// The numbers are typical values for pellet-grade bentonite. Replace them with your own lab data.
export const BENTONITE_TYPES = {
  current: {
    label: 'Current bentonite',
    note: 'Natural bentonite',
    rows: [
      ['Swelling index', '14', 'ml/2g'],
      ['Montmorillonite', '65', '%'],
      ['Moisture', '10', '%'],
      ['SiO₂', '56', '%'],
      ['Al₂O₃', '17', '%'],
      ['Fe₂O₃', '5.5', '%'],
      ['CaO', '3.2', '%'],
      ['MgO', '2.4', '%'],
      ['Na₂O', '0.6', '%'],
    ],
  },
  activated: {
    label: 'Activated bentonite',
    note: 'Treated to swell more',
    rows: [
      ['Swelling index', '28', 'ml/2g'],
      ['Montmorillonite', '75', '%'],
      ['Moisture', '9', '%'],
      ['SiO₂', '58', '%'],
      ['Al₂O₃', '18', '%'],
      ['Fe₂O₃', '4.5', '%'],
      ['CaO', '1.2', '%'],
      ['MgO', '2.0', '%'],
      ['Na₂O', '2.8', '%'],
    ],
  },
}

export const bentoniteOf = (v) => (v === 'activated' ? 'activated' : 'current')
