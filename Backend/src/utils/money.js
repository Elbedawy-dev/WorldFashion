function toPiasters(egp) {
  return Math.round(Number(egp || 0) * 100);
}

function fromPiasters(piasters) {
  return Number(piasters || 0) / 100;
}

module.exports = {
  toPiasters,
  fromPiasters,
};

