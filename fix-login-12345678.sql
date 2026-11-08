UPDATE users SET password_hash='$2b$12$5crpg0XgnxQ..BvdpNhcAe1H4wJCN.lkJE.J2j8GgK8Q7LqlsaoVG' WHERE email='test@local';
INSERT INTO users (name,username,email,password_hash,role,company_id,is_active) SELECT 'Test','test','test@local','$2b$12$5crpg0XgnxQ..BvdpNhcAe1H4wJCN.lkJE.J2j8GgK8Q7LqlsaoVG','EMPLOYEE',NULL,true WHERE NOT EXISTS (SELECT 1 FROM users WHERE email='test@local');
