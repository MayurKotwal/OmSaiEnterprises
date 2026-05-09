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
-- Table structure for table `nongst_customer`
--

DROP TABLE IF EXISTS `nongst_customer`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nongst_customer` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `mobile` varchar(15) NOT NULL,
  `address` text NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `mobile` (`mobile`)
) ENGINE=InnoDB AUTO_INCREMENT=106 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nongst_customer`
--

LOCK TABLES `nongst_customer` WRITE;
/*!40000 ALTER TABLE `nongst_customer` DISABLE KEYS */;
INSERT INTO `nongst_customer` VALUES (1,'M/S PRATAP TECHNOCATS PVT. LTD.','9823691093','503,AMONORA CHAMBERS MAGARPATTA ROAD HADPSAR','2025-02-10 06:28:37'),(2,'M/S SANDEEP BABAN BANGAR','860026619','1,G, No 101/1 At Post Yadgon, Juneer Pune 410504','2025-02-10 07:19:31'),(3,'AAMRA RESORT & BANQUET HALL','9423083607','At Post Udapur','2025-02-10 07:22:48'),(4,'M/S RUTUJA ENTERPRISE','9579319009','.','2025-02-10 07:25:55'),(6,'NITIN PRESSING','8888809843','W,206, S BLOCK MIDC BHOSARI PUNE411026','2025-02-11 13:49:52'),(7,'KIRAN DAGHE','8208978110','Kudalwadi','2025-02-14 06:57:06'),(8,'Vision developers','992369003','Nere','2025-02-16 09:10:10'),(9,'YASH LASERTEK INDIA','9673748068','Plot No PAP V93 Chakan Industrial Area Phase II Vasuli Pune 410501','2025-02-18 06:10:55'),(12,'YASH PRESSTAKE','7030958170','Plots no PAP V 54 Chakan industrial Phases II Vasuli Pune ','2025-02-18 06:40:45'),(14,'AAMRA RESORT & BANQUEYT HALL','+91 94230 83607','At Post Udapur, Pune, Maharashtra, 412409','2025-02-21 09:44:31'),(15,'Nalanda foundation','9156960045','Chinchwad','2025-02-21 14:06:30'),(16,'Shivam yadav','7875636336','Kudalwadi chikhali pune','2025-02-22 10:24:28'),(17,'Dakshin Darbar hotel','+91 7757-084111','Alndie','2025-02-24 09:04:05'),(18,'SHIVABHI MANDAP','9545714545','AKURDI','2025-02-25 12:37:50'),(19,'Shubham Borhade','+91 99221 29858','Chiklie ','2025-02-27 09:47:14'),(20,'श्री गजानन महाराज सर्व सेवा न्यास','98508 99632','सांगवी ','2025-02-27 13:00:43'),(21,'श्री गजानन महाराज सर्व सेवा न्यास, सांगवी','9850899632','सांगवी पुणे ','2025-02-27 13:19:30'),(25,'Shree gajanan mahraj sarv seva nyasa sanhavi','985089963','Sanghavi pune','2025-02-27 13:25:32'),(26,'Landmark developer','+91 8554-862340','Charoli','2025-02-28 14:09:08'),(27,'JP REALTORS','9359229148','MOSHI','2025-03-02 09:55:40'),(30,'MONT AQUA','8668203443','Borhade Vasti, Moshi, Maharashtra 412105','2025-03-15 08:20:01'),(31,'RKS BANQUET HALL','9604879781','MOSHI PUNE 411062','2025-03-17 08:32:44'),(33,'RKH BANQUET HALL','960487978','MOSHI PUNE.','2025-03-17 09:31:41'),(34,'Woodsville ph -2 co-operative housing society Ltd.','+919765793130','Borhade wadi moshi pune.','2025-03-20 09:28:56'),(35,'Shree Sai data infra','+91 77758 68157','Indrani Nagar Bhosari ','2025-03-25 14:50:55'),(36,'Chefs corporate services Pvt Ltd','7767062496','Office no 503 5 th floor tower 2 world trade centre kharadi Pune ','2025-03-27 10:05:27'),(38,'DHL SUPPLY CHAIN INDIA PVT. LTD.','7774943636','Talwade midc pune ','2025-04-10 10:23:53'),(39,'BS GROUP','+91 84828 23710','Chinchwad ','2025-04-16 10:30:02'),(40,'GURDAWARA SIKH SANGAT BHAGAT NAMDEV  JI','98223 72485‬','DIGHI PUNE -15','2025-04-19 14:51:25'),(41,'EXOTICA EVENTS','+91 95615 72731','Shop No. 007, Sec 30/32, Behind Chandrama Hotel, Opposite Aher Garden, Whalekarwadi Chincwad Pune 411033','2025-05-01 12:17:26'),(42,'PRIMAL SAUNDARYAM','9146012124','Moshi','2025-05-08 06:03:58'),(43,'Pakwan Hotel','8055871717','Barne wasti Moshi ','2025-05-11 07:43:37'),(44,'आनुष्का ईटरप्राजेस','+91 88887 55007','चर्होली','2025-05-16 04:59:30'),(49,'आनुष्का इंटरप्राजेस','88887 55007','चर्होली','2025-05-16 05:04:16'),(50,'NIYA AUTO COMPONENTS','9158000240','BHOSARI MIDC PUNE 411026','2025-06-11 04:41:58'),(51,'Clincy Constuction PVT LTD','8010053598','1st Floor A/3 Highway Towers Mumbai Pune Road Chinchwad 411019','2025-06-12 03:49:32'),(52,'Riz Flow Industries','98903 67650‬','T-65, Near Sana Kata, MIDC Bhosari, Pune Maharashtra-411026.','2025-06-16 08:22:59'),(53,'Harsh Constructin Pvt.Ltd','94239 80910','Sr.No.124/1,101,Castel Siland,Prabhat Road ,Baner,pune','2025-06-19 03:57:47'),(54,'Makerstrive Engineering Pvt Ltd','75075 87636‬','Oz Plaze, Viman Nagar, Near Phoenix Marketcity mall, Pune 411 014','2025-06-20 15:27:41'),(55,'GURUVARYA ACADEMY SCHOOL','92255 13878‬','gat no.1187, Ganesh nagar, Chikhali Aakurdi road, Chikhali  Pune 411062','2025-07-05 17:57:23'),(56,'Ezzi Markaz','81496 28775','Kasarwadi','2025-07-09 13:28:33'),(57,'वागेश्वर तरुण मंडळ','9922671627','मोशी बोऱ्हाडेवाडी ','2025-07-12 17:13:32'),(58,'Wageshwar tarun mandal','919922671627','Moshi borhadewadi','2025-07-12 17:15:23'),(59,'Recy energy Pvt Ltd','9112009204','Plot A66, H Block Morwadi, MIDC Pimpri','2025-08-07 11:51:12'),(60,'Smith international','99870 89175','Bhosari midc','2025-08-08 04:34:56'),(61,'Shree sai Datta Infra','+91 73850 53747','Mindewari site','2025-08-12 08:15:25'),(62,'Sagoti Hotel','83900 07676','Ravet ','2025-08-12 10:51:36'),(63,'SKS DEVOLPERS','7796605005','Alandi phta, chakan, pune','2025-08-29 09:06:40'),(64,'JAY SHIVRAY MITRA MANDAL','9699838681','Jadhawadi chikhali','2025-08-31 10:00:18'),(65,'Vipra Toolings','9766335798','gat no 166 near Saraswati vishwavidyalaya Sahayog nagar Talawade rd Pune ','2025-09-25 13:17:27'),(66,'Shankar Kundlik Chavan','9552914999','At Post - Dimbhe -B- Tel- Ambegawo - Dis. Pune ','2025-10-01 08:13:59'),(67,'Tulja bhavani mandir trus','9763948474','Moshi borhadewadi ','2025-10-07 10:48:46'),(68,'Sibas Ultrasonics Pvt Ltd','90963 28379‬','Gat No 175 Saptshrungi Housing Society Unit 2 Sonai Industrial In Front of Gagngiri Foods Ganesh Nagar Talawade','2025-10-09 09:20:36'),(69,'Nirmitee electricals','95950 57104‬','Mamurdi ','2025-10-11 12:39:35'),(70,'SWAMI SAMARTH SPACE','9604080808','4th Floor Gat No 606 A 407 Silver Skies Jadhavwadi ','2025-10-28 08:08:00'),(71,'KINARA SEA FOOD RESTAURANT','9822597914','Gharkul chowk chikhali ','2025-11-01 06:26:35'),(72,'BVG INDIA LTD','9175898946','PUNE,TALWADE SITE','2025-11-14 12:21:49'),(73,'Thergaon Jain sathnk','+91 98227 46456','Thergaon','2025-11-25 08:54:50'),(74,'Durvankur Sales Services','9850086495','Hjare wasti Mosahi ','2025-11-29 05:10:25'),(75,'Nimantran Hotel','9028506533','Moshi','2025-12-02 05:06:32'),(76,'Orane Refractories Pvt Ltd','8237589490','A-10 Pcmc Housing Society Ajmera Pimpri','2025-12-03 04:04:03'),(77,'Sibas ultrasonics pvt Ltd','8530952945‬','Talwade','2025-12-05 04:02:14'),(78,'Rayan shaha','7517807161','Nehrunagar','2025-12-08 10:32:23'),(79,'Nilesh Shet Borate','9623616263','Moshi ','2025-12-16 12:04:35'),(80,'Manisha Sham Lande','9762141555','Kasarwadi','2026-01-19 12:13:25'),(81,'Swaranjali enterprises','9881840848','Chimbli','2026-01-21 12:14:33'),(82,'kamal engineering and infra projects','9860036233','Akurdi ','2026-01-31 08:12:27'),(83,'SANDEEP BABAN BANGAR','8600266219','1, G. No. 101/1, At Post Yedgaon, Junnar, Junnar, Yedgaon, Pune, Maharashtra, 410504','2026-02-10 05:09:44'),(84,'Woods Villa Phase 1','9488006885','Boradewadi Moshi','2026-02-14 07:08:13'),(85,'MOHANLAL MATRANI CONSTRUCTION','9763642999','PUNE MAHRASHTRA','2026-02-18 08:16:32'),(86,'MRMM  GROUP','8380097108','Link road pipmriy','2026-02-26 09:46:24'),(87,'Mukta Dairy Farm','9373728460','Godwon Chouk ','2026-03-02 08:30:23'),(88,'Zafaa Banquets','9359061926','Masulkar colony ajmera ','2026-03-04 04:53:38'),(89,'Moraya Industries','+919921396084','Markal','2026-03-08 09:44:30'),(90,'Sonigra jewellers llp','985305745','Chinchawad pune','2026-03-20 13:47:31'),(91,'BLUE PEARL GROUP','9637963720','Baner pune 411045','2026-03-23 09:13:07'),(94,'Shriramnavami uthsav samiti','9545714540','Akurudi','2026-03-27 08:08:40'),(95,'Baban borhade','9767900360','Borhadewadi ','2026-03-27 08:17:32'),(96,'Jalam Hotel','94213 30675','Moshi ','2026-03-30 11:13:46'),(97,'Aditya Salunke','7498390236','Spin city sector 12','2026-04-01 06:50:25'),(99,'DR GAVAHANE DESTINATION','7058311811','Kokane chowk pune','2026-04-07 07:06:35'),(100,'NIL VADHAL PARTISHTHAN','8830277839','GODOWN CHOWK BHOSARI','2026-04-07 07:35:05'),(101,'Kiran Yelwande','1','MOI','2026-04-08 04:40:37'),(103,'BLUE PEARL REALTY','7972618012','Sr.no.38 pan car road baner pune 411045','2026-04-10 06:30:31'),(104,'Phoenix Fire Sevices and Equipments industries','8197120447','First floor, survey no 99,yashwant nagar, pimpri pune 411018','2026-04-13 05:49:16'),(105,'Hrimtron energy system pvt. Ltd.','7709887739','Chakan midc pune','2026-04-21 15:17:30');
/*!40000 ALTER TABLE `nongst_customer` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-04-25 16:41:28
