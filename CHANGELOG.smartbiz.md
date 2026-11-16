# SmartBiz Mobile — ประวัติเวอร์ชัน

SmartBiz Mobile มีเลขเวอร์ชันของตัวเอง แยกจาก SmartBiz Web และจาก chatwoot-mobile-app ที่ใช้เป็นฐาน

- **เลขเวอร์ชัน** อยู่ที่ `version` ใน `package.json` (รูปแบบ `MAJOR.MINOR.PATCH`) และ `app.config.ts` อ่านค่าจากที่นั่น
  - `PATCH` แก้บั๊ก
  - `MINOR` เพิ่มความสามารถใหม่
  - `MAJOR` เปลี่ยนแปลงใหญ่
- **Build** คือจำนวน commit ของโค้ดที่ build ส่งเข้ามาทาง `SMARTBIZ_BUILD_NUMBER`
  - Android ใช้เป็น `versionCode` เลขจึงเพิ่มขึ้นทุกครั้งและติดตั้งทับของเดิมได้
  - iOS ใช้ build number ที่ EAS นับให้ (`appVersionSource: remote`)
- **ดูได้ที่:** ตั้งค่า → ท้ายหน้า
  - บรรทัดแรก: `SmartBiz Mobile X.Y.Z (build N)`
  - บรรทัดที่สอง: เวอร์ชันของเซิร์ฟเวอร์ที่เชื่อมต่ออยู่
  - แตะเพื่อคัดลอกทั้งสองบรรทัด
- **ชื่อไฟล์ APK:** `smartbiz-mobile-<เวอร์ชัน>-b<build>-test.apk`
- **การออกเวอร์ชัน:**
  1. แก้ `version` ใน `package.json`
  2. เพิ่มหัวข้อในไฟล์นี้
  3. merge เข้า `main`
  4. ติด tag `vX.Y.Z` แล้ว push tag
  5. build APK จาก commit ที่ติด tag (`build-apk.sh --commit`)
  6. สร้าง GitHub Release จาก tag โดยใช้หัวข้อของเวอร์ชันนั้นในไฟล์นี้เป็นรายละเอียด แล้วแนบไฟล์ APK และ `.info.txt`
     (`gh release create vX.Y.Z --title "SmartBiz Mobile X.Y.Z (build N)" --notes-file ... <apk> <info>`)

## 1.1.0 — 2026-11-16

- รายการสนทนาแสดงความสำคัญ ผู้รับผิดชอบ ทีม และป้ายกำกับเป็นป้ายสี ถ้ายาวเกินจะขึ้นบรรทัดใหม่
- ค้นหาแบบเดียวกันทั้ง iOS และ Android, ช่องค้นหาแบบแคปซูล
- ปรับหัวแชต หน้าข้อมูลลูกค้า และโหมดมืด
- หน้าตั้งค่าแสดงเวอร์ชันแอปพร้อมเลข build และเวอร์ชันเซิร์ฟเวอร์
- ชื่อไฟล์ APK มีเลข build, `versionCode` เพิ่มขึ้นทุก build (ติดตั้งทับ 1.0.0 ได้)
- ค่าเริ่มต้นเชื่อมต่อกับ `smartbiz.wt.in.th`

## 1.0.0 — 2026-11-13

เวอร์ชันแรกของ SmartBiz Mobile พัฒนาต่อจาก chatwoot-mobile-app 4.11.3

- แบรนด์ SmartBiz, ภาษาไทย, เวลาแบบไทย
- หน้าตาใหม่แบบเดียวกับเว็บ: แถบแท็บแบบแคปซูล, app bar, ปุ่มสร้างการสนทนา
- รองรับ iOS และการเชื่อมต่อเซิร์ฟเวอร์ทดสอบแบบ http
