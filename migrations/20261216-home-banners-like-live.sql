-- Home page banners: same list as live Gaming Helper (16 Dec 2026).
-- The 4 game screenshots from the Gaming Helper test data are taken off, and live's robot banner is added.
-- The picture files are in assets/uploads/slider (shipped with the admin backend). Safe to run more than once.
DELETE FROM tbl_home_slider
 WHERE images IN ('1777662974414.png', '1777662959495.png', '1777661669855.jpeg', '1777662005728.png');

INSERT INTO tbl_home_slider (title, slider_heading, images, status, userBy, modified)
SELECT 'Robot banner', NULL, 'jpeg-robot-.jpeg', 1, 1, NOW()
  FROM DUAL
 WHERE NOT EXISTS (SELECT 1 FROM tbl_home_slider WHERE images = 'jpeg-robot-.jpeg');
