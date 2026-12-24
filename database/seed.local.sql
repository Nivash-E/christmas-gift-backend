USE christmas_gift_portal;

INSERT INTO members (id,full_name,mobile,masked_mobile,membership_id,district,is_eligible)
VALUES
(UUID(),'Demo Eligible Member','9876543210','98****3210','TVK-DEMO-001','Namakkal',TRUE),
(UUID(),'Demo Ineligible Member','9876543211','98****3211','TVK-DEMO-002','Namakkal',FALSE),
(UUID(),'Demo Member','9361813222','93****3222','TVK-DEMO-003','Namakkal',TRUE)
ON DUPLICATE KEY UPDATE
  full_name=VALUES(full_name),
  masked_mobile=VALUES(masked_mobile),
  membership_id=VALUES(membership_id),
  district=VALUES(district),
  is_eligible=VALUES(is_eligible);
