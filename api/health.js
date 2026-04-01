module.exports = (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'Discord Ticket Bot',
    note: 'This repository is Vercel-ready. A Discord gateway bot still needs a persistent process host for the live bot runtime.'
  });
};
