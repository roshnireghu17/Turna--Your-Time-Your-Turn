from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from hospitals.models import Hospital, Department
from doctors.models import Doctor, DoctorSchedule
from doctors.services import generate_all_doctor_slots
import datetime

User = get_user_model()

class Command(BaseCommand):
    help = 'Seeds sample hospitals, departments, doctors, schedules, and generates initial 30 days of slots.'

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE("[*] Seeding Turna healthcare dataset..."))

        # 1. Create Default Admin & Test Patient Users
        admin_user, created = User.objects.get_or_create(
            email='admin@turna.health',
            defaults={
                'username': 'turna_admin',
                'name': 'Turna SuperAdmin',
                'role': 'admin',
                'is_staff': True,
                'is_superuser': True,
            }
        )
        if created:
            admin_user.set_password('Admin@Turna2026')
            admin_user.save()
            self.stdout.write(self.style.SUCCESS("[+] Created SuperAdmin: admin@turna.health / Admin@Turna2026"))

        demo_patient, p_created = User.objects.get_or_create(
            email='demo.patient@turna.health',
            defaults={
                'username': 'demo_patient',
                'name': 'Aarav Sharma',
                'phone': '+91 98765 43210',
                'role': 'patient',
            }
        )
        if p_created:
            demo_patient.set_password('patient123')
            demo_patient.save()
            self.stdout.write(self.style.SUCCESS("[+] Created Demo Patient: demo.patient@turna.health / patient123"))

        # 2. Hospital Definitions
        hospitals_data = [
            {
                "name": "Apollo Multi-Specialty Hospital",
                "city": "Bengaluru",
                "address": "154/11, Bannerghatta Main Rd, Opposite IIM, Bilekahalli, Bengaluru, Karnataka 560076",
                "lat": 12.8988,
                "lng": 77.5996,
                "phone": "+91 80 2630 4050",
                "rating": 4.9,
                "image_url": "https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80",
                "departments": [
                    {
                        "name": "Cardiology",
                        "description": "Comprehensive cardiac care, interventional cardiology, and heart surgeries.",
                        "icon": "heart",
                        "doctors": [
                            {
                                "name": "Dr. Rajesh K. Varma",
                                "specialization": "Interventional Cardiologist",
                                "experience_years": 16,
                                "qualification": "MBBS, MD, DM (Cardiology), FACC",
                                "consultation_fee": 850.00,
                                "bio": "Senior interventional cardiologist with over 5000 successful coronary angioplasties and structural heart procedures.",
                                "profile_image": "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80",
                                "rating": 4.9
                            },
                            {
                                "name": "Dr. Ananya Roy",
                                "specialization": "Clinical Cardiologist & Electrophysiologist",
                                "experience_years": 10,
                                "qualification": "MBBS, DNB (Cardiology)",
                                "consultation_fee": 750.00,
                                "bio": "Specialist in heart rhythm disorders, pacemaker implantations, and preventive cardiovascular wellness.",
                                "profile_image": "https://images.unsplash.com/photo-1594824813512-58e137452d27?auto=format&fit=crop&w=400&q=80",
                                "rating": 4.8
                            }
                        ]
                    },
                    {
                        "name": "Neurology & Neurosurgery",
                        "description": "Advanced care for neurological disorders, stroke management, and spinal microsurgery.",
                        "icon": "brain",
                        "doctors": [
                            {
                                "name": "Dr. Vikramaditya Sen",
                                "specialization": "Senior Neurosurgeon",
                                "experience_years": 19,
                                "qualification": "MBBS, MS, MCh (Neurosurgery)",
                                "consultation_fee": 1200.00,
                                "bio": "Pioneer in minimally invasive brain and spinal surgery, neuro-oncology, and aneurysm coiling.",
                                "profile_image": "https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80",
                                "rating": 4.9
                            }
                        ]
                    },
                    {
                        "name": "Orthopedics & Joint Replacement",
                        "description": "Robotic joint replacements, sports injuries, and complex fracture trauma care.",
                        "icon": "bone",
                        "doctors": [
                            {
                                "name": "Dr. Priya Nair",
                                "specialization": "Orthopedic Surgeon & Arthroscopy Specialist",
                                "experience_years": 12,
                                "qualification": "MBBS, MS (Ortho), Fellowship in Joint Replacement (Germany)",
                                "consultation_fee": 650.00,
                                "bio": "Expert in robotic knee and hip replacements, ACL reconstruction, and sports medicine.",
                                "profile_image": "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80",
                                "rating": 4.8
                            }
                        ]
                    }
                ]
            },
            {
                "name": "Fortis Memorial Research Institute",
                "city": "Gurugram",
                "address": "Sector 44, Opposite HUDA City Centre Metro Station, Gurugram, Haryana 122002",
                "lat": 28.4595,
                "lng": 77.0725,
                "phone": "+91 124 492 1021",
                "rating": 4.8,
                "image_url": "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80",
                "departments": [
                    {
                        "name": "Pediatrics & Child Care",
                        "description": "Comprehensive neonatal, pediatric intensive care, and child development.",
                        "icon": "baby",
                        "doctors": [
                            {
                                "name": "Dr. Meenakshi Sundaram",
                                "specialization": "Pediatrician & Neonatologist",
                                "experience_years": 14,
                                "qualification": "MBBS, MD (Pediatrics), DCH",
                                "consultation_fee": 600.00,
                                "bio": "Compassionate pediatric care specializing in childhood immunization, respiratory disorders, and adolescent health.",
                                "profile_image": "https://images.unsplash.com/photo-1551601651-2a8555f1a136?auto=format&fit=crop&w=400&q=80",
                                "rating": 4.9
                            }
                        ]
                    },
                    {
                        "name": "Dermatology & Cosmetology",
                        "description": "Advanced laser treatments, clinical dermatology, and aesthetic skincare.",
                        "icon": "sparkles",
                        "doctors": [
                            {
                                "name": "Dr. Rohan Malhotra",
                                "specialization": "Consultant Dermatologist",
                                "experience_years": 8,
                                "qualification": "MBBS, MD (Dermatology)",
                                "consultation_fee": 500.00,
                                "bio": "Specialist in eczema, psoriasis, acne management, laser therapies, and anti-aging treatments.",
                                "profile_image": "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80",
                                "rating": 4.7
                            }
                        ]
                    },
                    {
                        "name": "Cardiology",
                        "description": "Dedicated 24/7 cardiac emergency and cath lab facilities.",
                        "icon": "heart",
                        "doctors": [
                            {
                                "name": "Dr. Sunil Grover",
                                "specialization": "Cardiothoracic Surgeon",
                                "experience_years": 21,
                                "qualification": "MBBS, MS, MCh (CTVS)",
                                "consultation_fee": 1000.00,
                                "bio": "Leader in beating-heart bypass surgeries, valve repairs, and aortic root reconstructions.",
                                "profile_image": "https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=400&q=80",
                                "rating": 4.9
                            }
                        ]
                    }
                ]
            },
            {
                "name": "Max Super Speciality Hospital",
                "city": "Delhi",
                "address": "1, 2, Press Enclave Road, Saket, New Delhi, Delhi 110017",
                "lat": 28.5284,
                "lng": 77.2185,
                "phone": "+91 11 2651 5050",
                "rating": 4.7,
                "image_url": "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=800&q=80",
                "departments": [
                    {
                        "name": "General Medicine & Internal Care",
                        "description": "Comprehensive primary care, diabetes management, and chronic disease supervision.",
                        "icon": "stethoscope",
                        "doctors": [
                            {
                                "name": "Dr. Kavita Joshi",
                                "specialization": "Consultant Physician",
                                "experience_years": 15,
                                "qualification": "MBBS, MD (General Medicine)",
                                "consultation_fee": 550.00,
                                "bio": "Specialist in metabolic syndromes, hypertension, lifestyle diseases, and infectious health.",
                                "profile_image": "https://images.unsplash.com/photo-1594824813512-58e137452d27?auto=format&fit=crop&w=400&q=80",
                                "rating": 4.8
                            }
                        ]
                    },
                    {
                        "name": "Gastroenterology & Hepatology",
                        "description": "Endoscopic ultrasound, liver disease treatment, and digestive tract care.",
                        "icon": "shield-plus",
                        "doctors": [
                            {
                                "name": "Dr. Arvind Chawla",
                                "specialization": "Gastroenterologist & Hepatologist",
                                "experience_years": 17,
                                "qualification": "MBBS, MD, DM (Gastroenterology)",
                                "consultation_fee": 900.00,
                                "bio": "Renowned authority on fatty liver disease, GERD, IBD, and therapeutic endoscopy.",
                                "profile_image": "https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80",
                                "rating": 4.9
                            }
                        ]
                    }
                ]
            },
            {
                "name": "AIIMS Apex Medical Center",
                "city": "Mumbai",
                "address": "Dr. Annie Besant Rd, Worli, Mumbai, Maharashtra 400018",
                "lat": 18.9986,
                "lng": 72.8174,
                "phone": "+91 22 2490 8000",
                "rating": 4.9,
                "image_url": "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=800&q=80",
                "departments": [
                    {
                        "name": "Cardiology",
                        "description": "Cutting edge heart transplant and robotic cardiac procedures.",
                        "icon": "heart",
                        "doctors": [
                            {
                                "name": "Dr. Siddharth Deshmukh",
                                "specialization": "Senior Cardiologist",
                                "experience_years": 18,
                                "qualification": "MBBS, MD, DM (Cardiology)",
                                "consultation_fee": 700.00,
                                "bio": "Specialist in heart failure management, echocardiography, and coronary interventions.",
                                "profile_image": "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80",
                                "rating": 4.9
                            }
                        ]
                    },
                    {
                        "name": "Orthopedics & Joint Replacement",
                        "description": "Spine surgery, arthroscopy, and trauma rehabilitation.",
                        "icon": "bone",
                        "doctors": [
                            {
                                "name": "Dr. Tanvi Parekh",
                                "specialization": "Orthopedic & Spine Surgeon",
                                "experience_years": 11,
                                "qualification": "MBBS, MS (Orthopedics)",
                                "consultation_fee": 650.00,
                                "bio": "Specialized in endoscopic spine surgery, disc herniation, and robotic knee arthroplasty.",
                                "profile_image": "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=400&q=80",
                                "rating": 4.8
                            }
                        ]
                    }
                ]
            }
        ]

        total_hospitals = 0
        total_departments = 0
        total_doctors = 0

        for h_data in hospitals_data:
            departments_data = h_data.pop("departments")
            hospital, _ = Hospital.objects.update_or_create(
                name=h_data["name"],
                defaults=h_data
            )
            total_hospitals += 1

            for d_data in departments_data:
                doctors_data = d_data.pop("doctors")
                department, _ = Department.objects.update_or_create(
                    hospital=hospital,
                    name=d_data["name"],
                    defaults=d_data
                )
                total_departments += 1

                for doc_data in doctors_data:
                    doctor, _ = Doctor.objects.update_or_create(
                        department=department,
                        name=doc_data["name"],
                        defaults=doc_data
                    )
                    total_doctors += 1

                    # Setup weekly schedules: Monday through Saturday (0 to 5)
                    # Morning: 09:00 - 13:00, Afternoon: 14:00 - 18:00
                    for day_idx in range(6):
                        DoctorSchedule.objects.get_or_create(
                            doctor=doctor,
                            day_of_week=day_idx,
                            start_time=datetime.time(9, 0),
                            defaults={
                                'end_time': datetime.time(13, 0),
                                'slot_duration_mins': 30,
                                'is_active': True
                            }
                        )
                        if day_idx < 5:
                            DoctorSchedule.objects.get_or_create(
                                doctor=doctor,
                                day_of_week=day_idx,
                                start_time=datetime.time(14, 0),
                                defaults={
                                    'end_time': datetime.time(17, 0),
                                    'slot_duration_mins': 30,
                                    'is_active': True
                                }
                            )

        self.stdout.write(self.style.SUCCESS(
            f"[+] Seeded {total_hospitals} Hospitals, {total_departments} Departments, {total_doctors} Doctors with full schedules."
        ))

        # 3. Generate slots for the next 30 days
        self.stdout.write(self.style.NOTICE("[*] Generating slots for next 30 days across all doctors..."))
        slot_stats = generate_all_doctor_slots(days_ahead=30)
        self.stdout.write(self.style.SUCCESS(
            f"[+] Slot generation completed! Processed {slot_stats['doctors_processed']} doctors, created {slot_stats['total_slots_created']} slots."
        ))
        self.stdout.write(self.style.SUCCESS("[OK] Turna seed data initialized successfully!"))
