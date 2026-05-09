CREATE DATABASE  IF NOT EXISTS `carfinance` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `carfinance`;
-- MySQL dump 10.13  Distrib 8.0.40, for Win64 (x86_64)
--
-- Host: localhost    Database: carfinance
-- ------------------------------------------------------
-- Server version	8.0.45-0ubuntu0.22.04.1

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `quotation_customer`
--

DROP TABLE IF EXISTS `quotation_customer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `quotation_customer` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) DEFAULT NULL,
  `mobile` varchar(15) DEFAULT NULL,
  `address` text,
  `gstin` varchar(15) DEFAULT NULL,
  `terms_conditions` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `quotation_customer`
--

LOCK TABLES `quotation_customer` WRITE;
/*!40000 ALTER TABLE `quotation_customer` DISABLE KEYS */;
INSERT INTO `quotation_customer` VALUES (1,'M/S CANGRAFT EQUIPMENT PVT LTD ','9762230555','pune','27AAFCC9810N1Z8','1. The Above rate are for shift basis pakeg of 8 hours 6 day working \n2.payment against submission of final bill\n3.gst tax 18%extra on basic amount \n','2025-02-10 09:50:16'),(2,'demo','568018090','gakzcsks skxvsld avxos f','CSKDVK638VDK','1. The Above rate are for shift basis pakeg of 8 hours 6 day working.\n2.payment against submission of final bill \n3.gst tax 18%extra on basic amount','2025-02-11 07:54:02'),(3,'SANMAARK LABS','7030230500','GAT NO 144, KURULI, PUNE NASHIK HIGHWAY, CHIMBLI PHATA, PUNE 410 501','...','1. The above rates are for Monthly basis Package -Of-240 Hours - 3- Month P/O\n2. If D/G Set is to be used for Standing\n3. D/G Set will be provided 1 Day after we have to receiving your P.O.& advance with cheque payment.\n4. Payment against submission of bill.\n5. GST tax 18% extra on basic amount.\n6. We will take complete responsibility of maintenance, spares \n8. On Side Cebal & Wayr Lug Cost Extra\n7. Our mechanics & helpers will be available 24 hours On Side any issues by regarding oprations.\n9. D/G Set to be used a maximum of 240 Hours Monthly extra Hours charges well be same.\n10.Contract should be for minimum 3Month','2025-02-28 08:56:04'),(4,'Avadhoot Engineering ','9175440175','Bhosari midc pune','27APXPD4802M1ZF','1. The above rates are for Monthly basis Pakeg -Of-240 Hours - 2 - Month P/O\n2. If D/G Set is to be used for Standing\n3. D/G Set will be provided 1 Day after we have to receiving your P.O.& advance with cheque payment.\n4. Payment against submission of bill.\n5. GST tax 18% extra on basic amount.\n6. We will take complete responsibility of maintenance, spares (HES)\n8. On Said Cebal & Wayr Lug Cost Extra\n7. Our mechanics & helpers will be available 24 hours On Said any issues by regarding oprations.\n9. D/G Set to be used a maximum of 240 Hours Monthly extra Hours charges well be same.\n10.Contract should be for minimum 2 Month','2025-02-28 11:38:32'),(5,'POOJA CASTING PVT. LTD.','8600108479','GAT NO. 253/1A CHAKAN TALEGAON ROAD KHARABWADI, CHAKAN, PUNE.','27AABCP0083A1ZZ',' The above rates are for Monthly basis Package -Of-240 Hours - 3 months P/O\n2. If D/G Set is to be used for Standing\n3. D/G Set will be provided 1 days after we have to receiving your P.O.& advance payment.\n4. Payment against submission of bill.\n5. We will take complete responsibility of maintenance, spares\n8. On Site Cabal & wire Lug Cost Extra\n7. Our mechanics & helpers will be available 24 hours On Site any issues by regarding oprations.\n9. D/G Set to be used a maximum of 240 Hours Monthly extra Hours charges well be same.','2025-03-15 06:52:52'),(6,'SKS DEVOLPERS','7796695005','JUNAAR ','BLANK','1. The above rates are for Monthly basis Package -Of-240 Hours - 6- Month P/O\n2. D/G Set will be provided 1 Day after we have to receiving your P.O.& advance with cheque payment.\n3. Payment against submission of bill.\n4. GST tax 18% extra on basic amount.\n5. On Side Cebal & Wayr Lug Cost Extra\n6. D/G Set to be used a maximum of 240 Hours Monthly extra Hours charges well be same.\n7.Contract should be for minimum 6Month','2025-04-11 07:36:15'),(7,'FCC CLUTCH INDIA PRIVATE LIMITED,','9156960045','CHAKAN-TALEGAN ROAD MAHALUNGE','08AACCF4739N1Z6','GST tax 18% extra on basic amount\nLoading on your sight','2025-05-07 09:01:08'),(8,'Fedrerl Bank ','8830285200','Moshi','27AABCT0020H1ZW','1. The above rates are for Monthly basis Package -Of-240 Hours - 3 Years P/O(10% increment after 3years)\n2. If D/G Set is to be used for Standing\n3. D/G Set will be provided 20 to 25 days after we have to receiving your P.O.& advance with cheque payment.\n4. Payment against submission of bill.\n5. We will take complete responsibility of maintenance, spares\n8. On Site Cabal & wire Lug Cost Extra\n7. Our mechanics & helpers will be available 24 hours On Site any issues by regarding oprations.\n9. D/G Set to be used a maximum of 240 Hours Monthly extra Hours charges well be same.\n10. generator consumes approximately 4.8 liters per hour at 100% load.','2025-05-24 07:12:04'),(9,'FEDERAL BANK','8830285200','MOSHI PUNE','27AABCT0020H1ZW','1. The above rates are for Monthly basis Package -Of-240 Hours - 12- Month P/O\n2. If D/G Set is to be used for Standing\n3. D/G Set will be provided 1 Day after we have to receiving your P.O.& advance with cheque payment.\n4. Payment against submission of bill.\n5. We will take complete responsibility of maintenance, spares\n8. On Side Cebal & Wayr Lug Cost Extra\n7. Our mechanics & helpers will be available 24 hours On Side any issues by regarding oprations.\n9. D/G Set to be used a maximum of 240 Hours Monthly extra Hours charges well be same.','2025-05-24 07:17:12'),(10,'S. S. ENGINEERS','9370452805','J-179 BHOSARI MIDC ','----','N/A','2025-06-21 12:22:22');
/*!40000 ALTER TABLE `quotation_customer` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-25 16:41:11
