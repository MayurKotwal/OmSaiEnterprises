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
-- Table structure for table `generator_quotation_customer`
--

DROP TABLE IF EXISTS `generator_quotation_customer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `generator_quotation_customer` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) DEFAULT NULL,
  `mobile` varchar(15) DEFAULT NULL,
  `address` text,
  `gstin` varchar(15) DEFAULT NULL,
  `terms_conditions` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `generator_quotation_customer`
--

LOCK TABLES `generator_quotation_customer` WRITE;
/*!40000 ALTER TABLE `generator_quotation_customer` DISABLE KEYS */;
INSERT INTO `generator_quotation_customer` VALUES (1,'HARSH CONSTRUCTION PVT LTD.','9423980910','CP OFFICE AT PCMC','N/A','1. The above rates are for per day basis Package -Of-8Hours P/O\n2. If D/G Set is to be used for Standing\n3. D/G Set will be provided 1 Day after we have to receiving your P.O.& advance with cheque payment.\n4. Payment against submission of bill.\n5. We will take complete responsibility of maintenance, spares\n8. On Side Cebal & Wayr Lug Cost Extra\n7. Our mechanics & helpers will be available 24 hours On Side any issues by regarding oprations.\n9. D/G Set to be used a maximum of 8 Hours  per day extra Hours charges well be same.','2025-05-17 09:42:19'),(2,'EL PROGRESO LANDMARKS','7499130080','Near png, shop no c-1 to c-4 Bhosarigaon','N/A','1. The above rates are for Monthly basis Package -Of-240 Hours - 6- Month P/O\n2. If D/G Set is to be used for Standing\n3. D/G Set will be provided 1 Day after we have to receiving your P.O.& advance with cheque payment.\n4. Payment against submission of bill.\n5. We will take complete responsibility of maintenance, spares\n8. On Side Cebal & Wayr Lug Cost Extra\n7. Our mechanics & helpers will be available 24 hours On Side any issues by regarding oprations.\n9. D/G Set to be used a maximum of 240 Hours Monthly extra Hours charges well be same.','2025-05-19 12:31:23'),(3,'Harsh Constructin Pvt.Ltd.','9423980910','Sr.No.124/1,101,Castel Siland,Prabhat Road ,Baner,pune.','N/A','■\nTERMS & CONDITIONS\n1. The above rates are for Monthly basis Package -Of-240 Hours - 1- Month P/O\n2. D/G Set will be provided 1 Day after we have to receiving your P.O.& advance with cheque payment.\n3. Payment against submission of bill.\n4. GST tax 18% extra on basic amount.\n5. On Side Cebal & Wayr Lug Cost Extra\n6. D/G Set to be used a maximum of 240 Hours Monthly extra Hours charges well be same.\n7.Contract should be for minimum 1Month','2025-05-21 12:32:43'),(4,'OM SAI ENIGNEERS','9860440019','BHOSARI ','N/A','1. The above rates are for Monthly basis Package -Of-240 Hours - 6- Month P/O\n2. If D/G Set is to be used for Standing\n3. D/G Set will be provided 1 Day after we have to receiving your P.O.& advance with cheque payment.\n4. Payment against submission of bill.\n5. We will take complete responsibility of maintenance, spares\n8. On Side Cebal & Wayr Lug Cost Extra\n7. Our mechanics & helpers will be available 24 hours On Side any issues by regarding oprations.\n9. D/G Set to be used a maximum of 240 Hours Monthly extra Hours charges well be same.','2025-06-03 06:42:14'),(5,'Ambadas laxmqn dahifale','8390220101','93 bhagwanbaba chowk pimline road nirmal nagar, sawadi, ahmdanagar mahrashtra -414003','N/A','For repariar retunable basis','2025-06-17 15:01:55'),(6,'Namo budhay moshi','9850048249','Moshi ','N/A',' ','2026-03-05 13:40:29'),(7,'Adhya properties','7218047376','Adhya radhakrishna chikhali near city pride school','N/A','N/A','2026-04-23 07:43:17');
/*!40000 ALTER TABLE `generator_quotation_customer` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-25 16:41:06
