# DRAFT privacy policy, for Kushal to review. Not published.

This file is not served by the site; `/privacy` is unchanged. Before it replaces the live page:
- have counsel check it against India's DPDP Act 2023 and Rules;
- fill every `[[...]]`;
- resolve the open points at the end.

It describes what the platform does as of 2026-12-12 (`~/aria-work/recap/PLATFORM-SECURITY-REVIEW.md`, `WEBSITE-REVIEW.md`).

---

# Privacy policy

Last updated: [[fixed date of publication, not today's date]]

Aria ("we") makes software that helps doctors write prescriptions. This policy covers:
- the website ariamed.ai;
- the doctor app at platform.ariamed.ai;
- the Aria phone app.

Contact: support@ariamed.ai. Grievance officer: [[name, email]].

## Who is responsible
For the clinical records a doctor creates, the **doctor or clinic** decides what is recorded and why. Aria processes those records on their behalf. For doctors' own accounts and website enquiries, Aria decides.

## What we collect
- **Website enquiries:** the email address (and name, if given) you submit. It is forwarded by email to the founders.
- **Doctor accounts:**
  - name, email, password (stored hashed), specialty;
  - registration number and state medical council, qualifications, clinic address (for the prescription letterhead).
- **Patient records created by a doctor:**
  - name, date of birth, sex, phone or email if entered;
  - visit notes, diagnoses, prescriptions.
- **Consultation recordings:** audio of the consultation, recorded only after the doctor confirms that the patient agreed. Also the transcript made from it.

## How it is used
To create and store prescriptions and visit notes, which the doctor reviews and signs, and to run the service. We do not sell personal data or use it for advertising.

## Who processes it for us
| Service | What it receives | Where |
|---|---|---|
| Neon (database) | Accounts, patient records, prescriptions | United States (AWS us-east-1) |
| Cloudflare (hosting, R2 storage) | All traffic; consultation audio and transcripts | Global network; audio stored in Western North America |
| Sarvam AI | Consultation audio, for transcription | [[confirm region]] |
| OpenAI | Transcripts and dictation, to draft the note | [[confirm region / data controls]] |
| xAI (Grok), Google (Gemini) | Clinical summaries, when clinical suggestions or interaction checks are used | [[confirm]] |
| Resend | Sign-in codes and enquiry emails | [[confirm]] |

## How long we keep it
- **Consultation audio and transcripts:** [[30 days, matching the in-app consent text, once the storage expiry rule is in place]].
- **Prescriptions and visit notes:** [[period required by medical record-keeping rules]].
- **Website enquiries:** [[e.g. 12 months]].

## Security
- Data is encrypted in transit (HTTPS) and at rest by our storage providers.
- Access to records is limited to the doctor who created them.

## Your choices
- **Doctors** can ask us to delete their account by writing to support@ariamed.ai. [[In-app deletion: planned.]]
- **Patients** should ask their doctor first. You can also write to us, and we will pass the request to the doctor and act on their instruction or the law.

---

## Open points for Kushal
1. **Location of data.** The site says "Data stays in India". This draft describes the actual locations (US database, North American audio storage). One of the two must change before both are public.
2. **Retention.** The 30-day audio promise needs the R2 lifecycle rule (platform review, finding 2) before it is true.
3. **Processor terms.** Confirm data-processing terms and regions for Sarvam, OpenAI, xAI, Google and Resend.
4. **App Store.** This page doubles as the phone app's privacy policy link.
