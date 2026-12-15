const routes = [
  // NOTE: order matters. `/api` (dashboardRouter, later in this array) has
  // `router.use(protect)` at the top, so any `/api/*` request that falls
  // through to it gets 401. Internal webhook must be declared BEFORE that
  // catch-all to be reachable without a Bearer token.
  { path: "/api/internal-notify", file: "internalNotifyRouter" },
  { path: "/api/internal/sync", file: "internalSyncRouter" },
  { path: "/api/auth", file: "authRouter" },
  { path: "/api/events", file: "eventRouter" },
  { path: "/api/sliders", file: "sliderRouter" },
  { path: "/api/home-slider", file: "homeSliderRoutes" },
  { path: "/api/home-introduction", file: "homeIntroductionRouter" },
  { path: "/api/team", file: "teamRouter" },
  { path: "/api/manage-match", file: "manageMatchRoutes" },
  { path: "/api/bets", file: "betRoutes" },
  { path: "/api/betting-mail", file: "bettingMailRouter" },
  { path: "/api/testimonials", file: "testimonialRouter" },
  { path: "/api/contact", file: "contactRouter" },
  { path: "/api/notifications", file: "notificationRouter" },
  { path: "/api/user-bank-account-field", file: "userBankAccountFieldRouter" },
  { path: "/api", file: "dashboardRouter" },
  { path: "/api/pages", file: "pageRouter" },
  { path: "/api/blogs", file: "blogRouter" },
  { path: "/api/matches", file: "matchRouter" },
  { path: "/api/common", file: "commonRouter" },
  { path: "/api/wallet", file: "depositRouter" },
  { path: "/api/wallet", file: "depositScreenshotRouter" },
  { path: "/api/wallet", file: "depositStatusRouter" },
  { path: "/api/wallet", file: "fakeDepositRouter" },
  { path: "/api/wallet", file: "bulkFakeDepositRouter" },
  { path: "/api/admin/withdrawal-request", file: "withdrawalReqRouter" },
  { path: "/api/admin/withdrawals", file: "withdrawalReqRouter" },
  { path: "/api/admin/wallet-report", file: "walletReportRouter" },
  { path: "/api/support-ticket", file: "supportTicketRouter" },
  { path: "/api/wallet", file: "pendingDepositRoutes" },
  { path: "/api/past-matches", file: "pastMatchRouter" },
  { path: "/api/cancel-matches", file: "cancelMatchRouter" },
  { path: "/api/coin-flip-current-matches", file: "coinFlipCurrentMatchesRouter" },
  { path: "/api/coin-flip-past-matches", file: "coinFlipPastMatchesRouter" },
  { path: "/api/coin-report", file: "coinReportRouter" },
  { path: "/api/coin-flip-selected-users", file: "coinFlipSelectedUsersRouter" },
  { path: "/api/winner", file: "winnerRouter" },
  { path: "/api/negative-balance", file: "negativeBalanceRouter" },
  { path: "/api/played-forward", file: "playedForwardRouter" },
  { path: "/api/website-mode", file: "websiteModeRouter" },
  { path: "/api/withdrawal-submit-button", file: "withdrawalSubmitButtonRouter" },
  { path: "/api/ocr-engine", file: "ocrSettingRouter" },
  { path: "/api/admin/permissions", file: "permissionRouter"},
  { path: "/api/add-adminbank", file: "addAdminbankRouter" },
  { path: "/api/fast-withdrawal", file: "fastWithdrawalRouter" },
  { path: "/api/deposit-log", file: "depositLogRouter" },
  { path: "/api/deposit-report", file: "depositReportRouter" },
  { path: "/api/withdrawal-report", file: "withdrawalReportRouter" },
  { path: "/api/check-balance", file: "checkBalanceRouter" },
  { path: "/api/demoids", file: "demoidsRouter" },
  { path: "/api/add-wd", file: "addWdRouter" },
  { path: "/api/bank-details", file: "bankDetailsRouter" },
  { path: "/api/fraud-bank-details", file: "fraudBankDetailsRouter" },
  { path: "/api/match-id-request", file: "matchIdRequestRouter" },
  { path: "/api/match-cutting", file: "matchCuttingRouter" },
  { path: "/api/admin/transfer-request", file: "transferRequestRouter" },
  { path: "/api/admin/transfer-history", file: "transferHistoryRouter" },
  { path: "/api/match-id-password-change-request", file: "matchIdPasswordChangeReqRouter" },
  { path: "/api/users-statistics", file: "usersStatticsRouter" },
  { path: "/api/register-user", file: "registerUserRouter" },
  { path: "/api/track-users", file: "trackUsersRouter" },
  { path: "/api/premium-levels", file: "premiumLevelRouter" },
  { path: "/api/block-user", file: "blockUserRouter" },
  { path: "/api/login-blocks", file: "loginBlockRouter" },
  { path: "/api/deposits", file: "depositRouter" },
  { path: "/api/bank-group-manager", file: "bankGroupManagerRouter" }
];
 
 
module.exports = (app) => {
  routes.forEach((route) => {
    const router = require(`../routes/${route.file}`);
    app.use(route.path, router);
  });
};

