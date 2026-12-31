export const SCORING = {
  kingsDrinker: 50,      // вытянул 4-го короля
  kingsParticipant: 15,  // остальные участники партии
  doodleMetersPerPoint: 50,
  doodleMaxPoints: 15,       // потолок за каждую игру; очки двух игр складываются
  bikeMetersPerPoint: 100,
  bikeFlipMeters: 25,        // бонус за сальто
  coinChance: 0.025,     // доля платформ с монеткой
  coinPoints: 1,         // каждая собранная монетка — очки в общий рейтинг, без потолка
  enemyFirstMeters: 100,  // высота появления первого существа
  enemyEveryMeters: 250,  // в среднем одно существо на столько метров
};
