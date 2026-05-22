module.exports = function getPriorityScore(source) {
  const map = {
    EMERGENCY: 100,
    PAID: 70,
    FOLLOWUP: 50,
    ONLINE: 30,
    WALKIN: 20
  };

  const score = map[source] || 10;
  console.log(`⚖️ Priority → ${source}: ${score}`);
  return score;
};
