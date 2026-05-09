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
-- Table structure for table `allentries`
--

DROP TABLE IF EXISTS `allentries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `allentries` (
  `id` text,
  `name_of_vehicle` text NOT NULL,
  `issued_to` text NOT NULL,
  `address` varchar(255) DEFAULT NULL,
  `agreed_amount` int NOT NULL,
  `received_amount` int NOT NULL,
  `date` text NOT NULL,
  `driver_expense` int DEFAULT NULL,
  `fuel_expense` int DEFAULT NULL,
  `maintenance` int DEFAULT NULL,
  `pending_amount` int GENERATED ALWAYS AS ((`agreed_amount` - `received_amount`)) STORED
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `allentries`
--

LOCK TABLES `allentries` WRITE;
/*!40000 ALTER TABLE `allentries` DISABLE KEYS */;
INSERT INTO `allentries` (`id`, `name_of_vehicle`, `issued_to`, `address`, `agreed_amount`, `received_amount`, `date`, `driver_expense`, `fuel_expense`, `maintenance`) VALUES ('MH14AZ7859','20kv Kirloskar ','N/A',NULL,0,0,'11/02/2026',0,0,0),('MH14AZ6134','25kv Cummins ','N/A',NULL,0,0,'3/12/2025',0,0,0),('MH12JF1958','40kv Tata','N/A',NULL,0,0,'04/04/2026',0,0,0),('MH16Q_2717','45kv Kirloskar','N/A',NULL,0,0,'23/04/2026',0,0,0),('MH04DD1381','62kv tata','N/A',NULL,0,0,'26/02/2026',0,0,0),('MH04FU1753','125kv Cummins','N/A',NULL,0,0,'13/11/2025',0,0,0),('MH14AZ5112','125kv Cummins','N/A',NULL,0,0,'11/03/2026',0,0,0),('MH04CG6502','250kv Cummins','N/A',NULL,0,0,'16/4/2025',0,0,0),('MH14AZ2412','40 KVA Mahindra','N/A',NULL,0,0,'14/04/2026',0,0,0),('MH14CP2769','20 kv kiroskar(2)','N/A',NULL,0,0,'13/04/2026',0,0,0),('MH04DD1382 (2)','62 kva ','N/A',NULL,0,0,'13/06/2025',0,0,0),('MH12 FD 1769','82 kva ','N/A',NULL,0,0,'11/03/2026',0,0,0),('MH14CP6664','35 kva Kirloskar ','EXOTICA EVENTS','Lonvala',3000,0,'22/04/2026',0,2800,0),('MH12 GT 5907','30 KVA CUMMINS','N/A',NULL,0,0,'16/02/2026',0,0,0),('MH 12 JF 0489','20 kva Kirloskar single phase ','Phoenix Fire','Nigoji',25000,0,'24/04/2026',0,0,0),('MH 14 DM 1339','250 KVA','N/A',NULL,0,0,'07/03/2026',0,0,0),('250 KVA','MH14 BJ2993','N/A',NULL,0,0,'08/04/2026',0,0,0);
/*!40000 ALTER TABLE `allentries` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-25 16:41:57
