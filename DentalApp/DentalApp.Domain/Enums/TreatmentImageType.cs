using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace DentalApp.Domain.Enums
{
    public enum TreatmentImageType
    {
        // Eski genel kategoriler: yeni fotoğrafta seçilemez, daha önce yüklenmiş fotoğraflar için durur
        LegacyIntraoral = 1,
        LegacyExtraoral = 2,

        XRay = 3,         // Röntgen
        Cephalometric = 4, // Sefalometrik
        Profile = 5,      // Hasta kartındaki profil fotoğrafı

        // Ağız dışı (yüz)
        ExtraoralFrontalRest = 6,         // Cephe İstirahat
        ExtraoralFrontalSmile = 7,        // Gülümseme
        ExtraoralObliqueRest = 8,         // 45 Derece İstirahat
        ExtraoralObliqueSmile = 9,        // 45 Derece Gülümseme
        ExtraoralProfileRest = 10,        // Profil İstirahat
        ExtraoralProfileSmile = 11,       // Profil Gülümseme

        // Ağız içi
        IntraoralFrontal = 12,            // Cephe
        IntraoralRightLateral = 13,       // Sağ Lateral
        IntraoralLeftLateral = 14,        // Sol Lateral
        IntraoralMaxillaryOcclusal = 15,  // Maksiller Okluzal
        IntraoralMandibularOcclusal = 16, // Mandibular Okluzal
        IntraoralRightOverjetOverbite = 17, // Sağ Overjet-Overbite
        IntraoralLeftOverjetOverbite = 18,  // Sol Overjet-Overbite
    }
}
