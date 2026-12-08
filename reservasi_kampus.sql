-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Waktu pembuatan: 13 Nov 2026 pada 13.07
-- Versi server: 10.4.32-MariaDB
-- Versi PHP: 8.5.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `reservasi_kampus`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `gedung`
--

CREATE TABLE `gedung` (
  `id` int(11) NOT NULL,
  `nama_gedung` varchar(100) NOT NULL,
  `deskripsi` text DEFAULT NULL,
  `jumlah_lantai` int(11) DEFAULT 1,
  `penjaga_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `gedung`
--

INSERT INTO `gedung` (`id`, `nama_gedung`, `deskripsi`, `jumlah_lantai`, `penjaga_id`) VALUES
(1, 'Gedung GKB', 'Gedung Kuliah Bersama', 3, 2),
(2, 'Gedung GSG', 'Gedung Serba Guna', 1, NULL),
(3, 'Sfs', 'Smart food security ', 3, 2);

-- --------------------------------------------------------

--
-- Struktur dari tabel `reservasi`
--

CREATE TABLE `reservasi` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `ruangan_id` int(11) NOT NULL,
  `tanggal` date NOT NULL,
  `waktu_mulai` time NOT NULL,
  `waktu_selesai` time NOT NULL,
  `tujuan` text NOT NULL,
  `status` enum('menunggu','disetujui','ditolak') DEFAULT 'menunggu',
  `alasan_penolakan` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `reservasi`
--

INSERT INTO `reservasi` (`id`, `user_id`, `ruangan_id`, `tanggal`, `waktu_mulai`, `waktu_selesai`, `tujuan`, `status`, `alasan_penolakan`, `created_at`) VALUES
(1, 1, 1, '2026-12-10', '09:00:00', '12:00:00', 'Rapat koordinasi ', 'disetujui', NULL, '2026-11-08 13:21:10'),
(2, 1, 3, '2026-11-25', '09:00:00', '12:00:00', 'Rapat jurusan ', 'menunggu', NULL, '2026-11-10 07:38:22'),
(3, 1, 3, '2026-05-07', '00:00:09', '00:00:12', 'Rapat koordinasi ', 'menunggu', NULL, '2026-11-10 07:39:53'),
(4, 1, 6, '0000-00-00', '00:00:09', '00:00:12', 'Rapat koordinasi ', 'menunggu', NULL, '2026-11-10 07:40:16'),
(5, 1, 2, '2026-06-14', '00:00:09', '00:00:12', 'Rapat UKM ', 'ditolak', 'Ruangan di pakai ', '2026-11-10 08:06:23'),
(6, 1, 3, '2026-01-05', '00:00:09', '00:00:12', 'Rapat koordinasi ', 'menunggu', NULL, '2026-11-10 08:07:53'),
(7, 3, 8, '2026-11-12', '07:00:00', '12:00:00', 'Rapat istimewa', 'disetujui', NULL, '2026-11-11 01:25:26');

-- --------------------------------------------------------

--
-- Struktur dari tabel `ruangan`
--

CREATE TABLE `ruangan` (
  `id` int(11) NOT NULL,
  `gedung_id` int(11) NOT NULL,
  `nama_ruangan` varchar(100) NOT NULL,
  `lantai` varchar(50) DEFAULT NULL,
  `kapasitas` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `ruangan`
--

INSERT INTO `ruangan` (`id`, `gedung_id`, `nama_ruangan`, `lantai`, `kapasitas`) VALUES
(1, 1, 'Ruang 3.11', 'Lantai 3', 40),
(2, 1, 'Ruang 3.12', 'Lantai 3', 40),
(3, 2, 'Aula Utama GSG', 'Lantai 1', 500),
(4, 1, 'Ruang 3.11', 'Lantai 3', 40),
(5, 1, 'Ruang 3.12', 'Lantai 3', 40),
(6, 2, 'Aula Utama GSG', 'Lantai 1', 500),
(7, 3, 'Ruangan 1.1', 'Lantai 1', 50),
(8, 3, 'Ruang 1.2', 'Lantai 1', 50);

-- --------------------------------------------------------

--
-- Struktur dari tabel `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `nama` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('mahasiswa','penjaga','admin') DEFAULT 'mahasiswa',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `users`
--

INSERT INTO `users` (`id`, `nama`, `email`, `password`, `role`, `created_at`) VALUES
(1, 'Eka Test', 'eka@gmail.com', '123', 'mahasiswa', '2026-11-08 12:47:29'),
(2, 'Pak Joko', 'joko@polinela.ac.id', '123', 'penjaga', '2026-11-10 07:16:21'),
(3, 'Budi Santoso ', 'budi@gmail.com', '6789', 'mahasiswa', '2026-11-11 00:25:55'),
(4, 'Admin Polinela', 'admin@polinela.ac.id', 'admin123', 'admin', '2026-11-11 00:36:05'),
(5, 'Bu Ani ', 'ani@gmail.com', '12345', 'penjaga', '2026-11-11 00:45:35'),
(6, 'chaesar', 'chaesar@gmail.com', 'chaesar123', 'mahasiswa', '2026-11-11 05:23:49');

--
-- Indexes for dumped tables
--

--
-- Indeks untuk tabel `gedung`
--
ALTER TABLE `gedung`
  ADD PRIMARY KEY (`id`),
  ADD KEY `penjaga_id` (`penjaga_id`);

--
-- Indeks untuk tabel `reservasi`
--
ALTER TABLE `reservasi`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `ruangan_id` (`ruangan_id`);

--
-- Indeks untuk tabel `ruangan`
--
ALTER TABLE `ruangan`
  ADD PRIMARY KEY (`id`),
  ADD KEY `gedung_id` (`gedung_id`);

--
-- Indeks untuk tabel `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT untuk tabel yang dibuang
--

--
-- AUTO_INCREMENT untuk tabel `gedung`
--
ALTER TABLE `gedung`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT untuk tabel `reservasi`
--
ALTER TABLE `reservasi`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT untuk tabel `ruangan`
--
ALTER TABLE `ruangan`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT untuk tabel `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `gedung`
--
ALTER TABLE `gedung`
  ADD CONSTRAINT `gedung_penjaga_fk` FOREIGN KEY (`penjaga_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Ketidakleluasaan untuk tabel `reservasi`
--
ALTER TABLE `reservasi`
  ADD CONSTRAINT `reservasi_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `reservasi_ibfk_2` FOREIGN KEY (`ruangan_id`) REFERENCES `ruangan` (`id`) ON DELETE CASCADE;

--
-- Ketidakleluasaan untuk tabel `ruangan`
--
ALTER TABLE `ruangan`
  ADD CONSTRAINT `ruangan_ibfk_1` FOREIGN KEY (`gedung_id`) REFERENCES `gedung` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
