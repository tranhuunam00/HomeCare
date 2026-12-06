import "./App.css";
import Home from "./pages/home";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import TiradPage from "./pages/tirads";
import LoginForm from "./pages/authentication/LoginForm";
import { ToastContainer } from "react-toastify";
import Recist from "./pages/recist";
import Profile from "./pages/profile/Profile";
import ProductList from "./pages/products/ProductsList";
import AccountPage from "./pages/account/AccountPage";
import MyWallet from "./pages/wallets/MyWallet";
import PaymentScreen from "./pages/payments/PaymentScreen";
import CustomerList from "./pages/customers/CustomerList";
import OrderList from "./pages/orders/OrderList";
import StaffPage from "./pages/staff/StaffPage";
import HomeCareLanding from "./pages/landingpage/HomeCareLanding";
import RegisterForm from "./pages/authentication/RegisterForm";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import ClinicList from "./pages/clinics/ClinicList";
import useAuthInitializer from "./hooks/useAuthInitializer";
import ProtectedRoute, { AdminRoute } from "./ProtectedRoute";
import TemplateList from "./pages/products/TemplatesList/TemplateList";
import AddOrEditTemplateProduct from "./pages/products/TemplateProduct/AddTemplateProduct";
import TemplatePrintList from "./pages/products/TemplatePrint/TemplatePrintList/TemplatePrintList";
import TemplatePrintPreview from "./pages/products/TemplatePrintPage/TemplatePrintPage";
import TemplatePrintUse from "./pages/products/TemplatePrintUse/TemplatePrintUse";
import DoctorPrintTemplateList from "./pages/products/DoctorUseTemplate/DoctorUseTemplate";
import PatientTablePage from "./pages/patient/PatientDiagnoseList";
import PatientFormPage from "./pages/patient/New/PatientFormPage";
import PatientDiagnoseDetailPage from "./pages/patient/Detail/DetailPatientDiagnose";
import PatientUseTemplate from "./pages/patient/Use/PatientUseTemplate";
import ViewTemplateProduct from "./pages/products/TemplateProduct/ViewTemplateProduct";
import TemplateServiceList from "./pages/template_service/TemplateServiceList";
import ExamPartList from "./pages/template_service/ExamPart/ExamPartList";
import TiradsForm from "./pages/advance/Tirad/TiradsForm";
import LungRADSForm from "./pages/advance/LungRADS/LungRadForm";
import BiradsForm from "./pages/advance/BIRADS/BiradsForm";
import BoneAgeForm from "./pages/advance/BONEAGE/BoneAgeForm";
import DipssForm from "./pages/advance/D-IPSS/DipssForm";
import FraminghamForm from "./pages/advance/Framingham/FraminghamForm";
import ChildPughForm from "./pages/advance/D-CPS/ChildPughForm";
import ContactForm from "./pages/contacts/ContactForm";
import ContactAdminList from "./pages/contacts/list/ContactList";
import ModifiedCTSIForm from "./pages/advance/CTSI/CtsiForm";
import AASTKidneyForm from "./pages/advance/AASTKidneyForm/AASTKidneyForm";
import AASTLiverForm from "./pages/advance/AASTLiverForm/AASTLiverForm";
import BosniakForm from "./pages/advance/BosniakForm/BosniakForm";
import LIRADSForm from "./pages/advance/Lirad/LIRADSForm";
import ORADSModalityOnly from "./pages/advance/oRADS/OradsForm";
import PacsViewerPage from "./pages/pacs/PacsViewerPage";
import FormVer2 from "./pages/formver2/Test";
import DFormVer2 from "./pages/formver2/FormVer2";
import FormVer2List from "./pages/formver2/list/FormVer2List";
import DoctorChooseForm from "./pages/doctor_use_form_ver2/DoctorChooseForm";
import FormVer2NameList from "./pages/formver2/name/FormVer2NameList";
import DoctorUseDFormVer2 from "./pages/doctor_use_form_ver2/use/DoctorIUseFormVer2";
import DoctorUseFormVer2List from "./pages/doctor_use_form_ver2/list/DoctorUseFormVer2List";
import API_CALL from "./services/axiosClient";
import { useGlobalAuth } from "./contexts/AuthContext";
import { useEffect, useState } from "react";
import OnboardingWizard from "./components/OnboardingWizard/OnboardingWizard";
import SubscriptionPage from "./pages/packages/SubscriptionPage";
import PackageRequestsList from "./pages/packages/packageRequests/PackageRequestsList";
import UserPackagesList from "./pages/packages/userPackages/UserPackagesList";
import { getUsablePackageCodes } from "./constant/permission";
import { USER_ROLE } from "./constant/app";
import { IS_MOBILE_APP } from "./constant/platform";
import STORAGE from "./services/storage";
import PrivacyPolicy from "./components/policy/PrivacyPolicy";
import PartnerList from "./pages/intergrate/partners/partnersList";
import UltrasoundBungForm from "./pages/sono/details/bung/sono.bung";
import SonoList from "./pages/sono/list/SonoList";
import DFormVer3 from "./pages/formver3/FormVer3";
import FormVer3List from "./pages/formver3/list/FormVer3List";
import ForgotPasswordPage from "./pages/authentication/ForgotPasswordPage";
import DoctorUseDFormVer3 from "./pages/formver3/doctor_use_formver3/use/DoctorIUseFormVer3";
import UserGuidePage from "./pages/landingpage/guild/UserGuidePage";
import GuideMenuWorkListPage from "./pages/landingpage/guild/worklist/GuideMenuWorkListPage";
import GuideMenuAppPage from "./pages/landingpage/guild/app/GuideMenuAppPage";
import GuideMenuManagePage from "./pages/landingpage/guild/manage/GuideMenuManagePage";
import GuideMenuManagePrintPage from "./pages/landingpage/guild/manage/GuideMenuManagePrintPage";
import GuideMenuSubscriptionPage from "./pages/landingpage/guild/subcription/GuideMenuSubscriptionPage";
import GuideMenuManagerClinicPage from "./pages/landingpage/guild/manage/GuideMenuManageClinicPage";
import GuideMenuManagerServicePage from "./pages/landingpage/guild/manage/GuideMenuManageServicePage";
import GuideMenuReadResultPage from "./pages/landingpage/guild/worklist/GuideMenuReadResultPage";
import DSpleenForm from "./pages/advance/DSpleenForm/DSpleenForm";
import DPancreasForm from "./pages/advance/DPancreasForm/DPancreasForm";
import PiradsForm from "./pages/advance/PIRADS/PiradsForm";
import ApplicationsPage from "./pages/landingpage/questinary/ApplicationsPage";
import PricingPage from "./pages/landingpage/guild/package/PricingPage";
import Lirads2Form from "./pages/advance/Lirads2Form/Lirads2Form";
import LungcancerForm from "./pages/advance/cancer/LungCancer/LungcancerForm";
import LivercancerForm from "./pages/advance/cancer/LiverCancer/LivercancerForm";
import ColorectalcancerForm from "./pages/advance/cancer/Colorectal/ColorectalcancerForm";
import OesophaguscancerForm from "./pages/advance/cancer/Oesophagus/OesophaguscancerForm";
import PancreascancerForm from "./pages/advance/cancer/Pancreas/PancreascancerForm";
import KidneycancerForm from "./pages/advance/cancer/Kidney/KidneycancerForm";
import OvarycancerForm from "./pages/advance/cancer/OvaryCancer/OvarycancerForm";
import CervixcancerForm from "./pages/advance/cancer/CervixCancer/CervixcancerForm";
import ProstatecancerForm from "./pages/advance/cancer/Prostate/ProstatecancerForm";
import AuditLogsList from "./pages/audit-logs/AuditLogsList";
import Admin5TierTemplate from "./pages/admin_5tier_template/Admin5TierTemplate";

// Viewer mở theo ca bệnh (?patientDiagnoseId=) bắt buộc đăng nhập, vì mọi API /api/pacs/* đều cần token.
// Không có patientDiagnoseId = chế độ đọc file DICOM cục bộ -> vẫn cho truy cập tự do.
function PacsViewerRoute() {
  const location = useLocation();
  const hasCase = new URLSearchParams(location.search).get("patientDiagnoseId");
  if (hasCase && !localStorage.getItem("TOKEN")) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <PacsViewerPage />;
}

// App mobile không có landing page: vào thẳng worklist nếu đã đăng nhập, ngược lại về màn đăng nhập.
function MobileEntry() {
  return <Navigate to={localStorage.getItem("TOKEN") ? "/home" : "/login"} replace />;
}

function App() {
  useAuthInitializer();
  const { user, doctor, printTemplateGlobal, userPackages } = useGlobalAuth();
  const [wizardOpen, setWizardOpen] = useState(false);

  const isProfileIncomplete = (doc) => {
    if (!doc) return false;
    // Chỉ kích hoạt wizard nếu bác sĩ hoàn toàn mới chưa thiết lập họ tên hoặc chưa chọn phòng khám
    return !doc.full_name || !doc.id_clinic;
  };

  useEffect(() => {
    const isDismissed = sessionStorage.getItem("HOMECARE_WIZARD_DISMISSED") === "true";
    if (isDismissed) {
      setWizardOpen(false);
      return;
    }

    if (
      doctor &&
      user?.id_role != USER_ROLE.ADMIN &&
      isProfileIncomplete(doctor)
    ) {
      setWizardOpen(true);
    } else {
      setWizardOpen(false);
    }
  }, [doctor?.id, doctor?.full_name, doctor?.id_clinic]);

  return (
    <BrowserRouter>
      <Routes>
        <Route index element={IS_MOBILE_APP ? <MobileEntry /> : <HomeCareLanding />} />
        <Route path="/" element={IS_MOBILE_APP ? <MobileEntry /> : <HomeCareLanding />} />
        <Route path="/login" element={<LoginForm />} />
        <Route path="/register" element={<RegisterForm />} />
        <Route path="/contact" element={<ContactForm />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/guild" element={<UserGuidePage />} />
        <Route path="/guild/worklist" element={<GuideMenuWorkListPage />} />
        <Route path="/guild/app" element={<GuideMenuAppPage />} />
        <Route path="/guild/manage" element={<GuideMenuManagePage />} />
        <Route path="/guild/report" element={<GuideMenuReadResultPage />} />
        <Route path="/applications" element={<ApplicationsPage />} />
        <Route path="/pricing" element={<PricingPage />} />

        <Route
          path="/guild/manage/clinic"
          element={<GuideMenuManagerClinicPage />}
        />

        <Route
          path="/guild/manage/service"
          element={<GuideMenuManagerServicePage />}
        />

        <Route
          path="/guild/manage/print-template"
          element={<GuideMenuManagePrintPage />}
        />
        <Route
          path="/guild/subscription"
          element={<GuideMenuSubscriptionPage />}
        />

        <Route path="/pacs/viewer" element={<PacsViewerRoute />} />

        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        >
          <Route index element={<PatientTablePage />} />
          <Route path="tirad" element={<TiradsForm />} />
          <Route path="Lirads2" element={<Lirads2Form />} />
          <Route path="lungrad" element={<LungRADSForm />} />
          <Route path="birad" element={<BiradsForm />} />
          <Route path="boneage" element={<BoneAgeForm />} />
          <Route path="dipss" element={<DipssForm />} />
          <Route path="D-Spleen" element={<DSpleenForm />} />
          <Route path="D-COR" element={<FraminghamForm />} />
          <Route path="D-CPS" element={<ChildPughForm />} />
          <Route path="D-BALTHAZA" element={<ModifiedCTSIForm />} />
          <Route path="D-VOTHAN" element={<AASTKidneyForm />} />
          <Route path="D-VOGAN" element={<AASTLiverForm />} />
          <Route path="D-BOSNIAK" element={<BosniakForm />} />
          <Route path="D-LIRADS" element={<LIRADSForm />} />
          <Route path="D-Pan" element={<DPancreasForm />} />
          <Route path="D-ORADS" element={<ORADSModalityOnly />} />
          <Route path="D-Pirads" element={<PiradsForm />} />
          <Route path="tirads_nn" element={<TiradPage />} />
          <Route path="recist_nn" element={<Recist />} />
          <Route path="products" element={<ProductList />} />
          <Route path="templates" element={<TemplateList />} />
          <Route path="partners" element={<PartnerList />} />

          <Route path="Lungcancer" element={<LungcancerForm />} />
          <Route path="Livercancer" element={<LivercancerForm />} />
          <Route path="Colorectalcancer" element={<ColorectalcancerForm />} />
          <Route path="Oesophaguscancer" element={<OesophaguscancerForm />} />
          <Route path="Pancreascancer" element={<PancreascancerForm />} />
          <Route path="Kidneycancer" element={<KidneycancerForm />} />
          <Route path="Ovarycancer" element={<OvarycancerForm />} />
          <Route path="Cervixcancer" element={<CervixcancerForm />} />
          <Route path="Prostatecancer" element={<ProstatecancerForm />} />

          <Route
            path="sono/use/patient-diagnose/:patient_diagnose_id"
            element={<UltrasoundBungForm />}
          />
          <Route path="sono/bung/:id" element={<UltrasoundBungForm />} />
          <Route path="sono/bung" element={<UltrasoundBungForm />} />
          <Route path="sono/list" element={<SonoList />} />

          <Route
            path="form-drad/use/detail/:id"
            element={<DoctorUseDFormVer2 isUse={true} />}
          />
          <Route
            path="form-drad/use/patient-diagnose/:patient_diagnose_id"
            element={<DoctorUseDFormVer2 isUse={true} />}
          />
          <Route
            path="form-drad/use"
            element={<DoctorUseDFormVer2 isUse={true} />}
          />

          <Route
            path="form-drad-v3/use/patient-diagnose/:patient_diagnose_id"
            element={<DoctorUseDFormVer3 isUse={true} />}
          />

          <Route
            path="doctor-use-formver3/detail/:id_doctor_use_formver3/:is_print"
            element={<DoctorUseDFormVer3 isUse={true} />}
          />

          <Route
            path="doctor-use-formver3/detail/:id_doctor_use_formver3"
            element={<DoctorUseDFormVer3 isUse={true} />}
          />

          <Route
            path="doctor-use-form-drad/detail/:id"
            element={<DoctorUseDFormVer2 isUse={true} />}
          />

          <Route
            path="doctor-use-form-drad"
            element={<DoctorUseFormVer2List />}
          />

          <Route path="form-drad/detail/:id" element={<AdminRoute><DFormVer2 /></AdminRoute>} />
          <Route path="form-drad-v3/detail/:id" element={<AdminRoute><DFormVer3 /></AdminRoute>} />

          <Route path="form-drad" element={<AdminRoute><DFormVer2 /></AdminRoute>} />
          <Route path="form-drad-v3" element={<AdminRoute><DFormVer3 /></AdminRoute>} />

          <Route path="form-drad-list" element={<AdminRoute><FormVer2List /></AdminRoute>} />
          <Route path="form-drad-list-v3" element={<AdminRoute><FormVer3List /></AdminRoute>} />

          <Route path="form-ver2-names" element={<AdminRoute><FormVer2NameList /></AdminRoute>} />
          <Route
            path="form-ver3-names"
            element={<AdminRoute><FormVer2NameList version="v.3" /></AdminRoute>}
          />

          <Route path="form-choose-form/:id" element={<DoctorChooseForm />} />

          <Route
            path="/home/templates/add"
            element={<AddOrEditTemplateProduct />}
          />
          <Route
            path="/home/templates/edit/:id"
            element={<AddOrEditTemplateProduct />}
          />
          <Route path="template_services" element={<AdminRoute><TemplateServiceList /></AdminRoute>} />
          <Route path="exam-parts" element={<AdminRoute><ExamPartList /></AdminRoute>} />
          <Route path="clinical-templates" element={<AdminRoute><Admin5TierTemplate /></AdminRoute>} />

          <Route
            path="/home/templates/view/:id"
            element={<ViewTemplateProduct />}
          />

          <Route path="templates-print" element={<TemplatePrintList />} />
          <Route
            path="templates-print/edit/:id_print_template"
            element={<TemplatePrintPreview />}
          />
          <Route
            path="templates-print/create"
            element={<TemplatePrintPreview />}
          />
          <Route path="doctor-used" element={<DoctorPrintTemplateList />} />
          <Route
            path="templates-print/use/:id_print_template"
            element={<TemplatePrintUse />}
          />
          <Route path="profile" element={<Profile />} />
          <Route path="profile/:idDoctor" element={<Profile />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="wallet" element={<MyWallet />} />
          <Route path="payments" element={<PaymentScreen />} />
          <Route path="customers" element={<AdminRoute><CustomerList /></AdminRoute>} />
          <Route path="orders" element={<OrderList />} />
          <Route path="staffs" element={<StaffPage />} />
          <Route path="clinics" element={<ClinicList />} />
          <Route path="contacts-admin" element={<AdminRoute><ContactAdminList /></AdminRoute>} />

          <Route path="patients-diagnose" element={<PatientTablePage />} />
          <Route
            path="patients-diagnose/create"
            element={<PatientFormPage />}
          />
          <Route
            path="patients-diagnose/use/:id_patient_diagnose"
            element={<PatientUseTemplate />}
          />
          <Route
            path="patients-diagnose/edit/:id"
            element={<PatientFormPage />}
          />
          <Route
            path="patients-diagnose/:id"
            element={<PatientDiagnoseDetailPage />}
          />

          <Route path="subscription" element={<SubscriptionPage />} />
          <Route path="package-request" element={<PackageRequestsList />} />
          <Route path="package-user" element={<UserPackagesList />} />
          <Route path="audit-logs" element={<AuditLogsList />} />
        </Route>
      </Routes>
      <OnboardingWizard
        open={wizardOpen}
        onClose={() => {
          setWizardOpen(false);
          sessionStorage.setItem("HOMECARE_WIZARD_DISMISSED", "true");
        }}
        doctorId={doctor?.id}
        API={API_CALL}
      />
      <ToastContainer />
    </BrowserRouter>
  );
}

export default App;
