import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from sop_visuals import with_caption,prose_raster,division_index,fingerprint

class VisualRegions(unittest.TestCase):
    def test_valid_encoded_images_survive_unsupported_four_bit_predictor(self):
        from pdfminer.pdfexceptions import PDFValueError
        import hashlib
        class Stream:
            def get_data(self):raise PDFValueError("Unsupported `bitspercomponent': 4")
            def get_rawdata(self):return b'original-encoded-image'
        self.assertEqual(fingerprint({'stream':Stream()}),hashlib.sha256(b'original-encoded-image').hexdigest())
    def test_attachment_contents_divisions_are_not_figures(self):
        self.assertTrue(division_index('별 지\n1. 신고서\n2. 현지조사표'))
        self.assertTrue(division_index('310\n별 표 / 별 지\n1. 용구\n2. 신고서'))
        self.assertFalse(division_index('[별표 23]\n1. 실제 본문\n2. 준수사항'))
    def test_caption_note_and_wrapped_note_are_preserved_but_next_section_is_not(self):
        rows=[((95,75,405,93),'그림 1. 방역 절차'),((100,305,400,315),'주: 적용 조건을 함께 확인한다.'),((100,319,400,331),'예외 조건은 다음과 같다.'),((100,350,400,365),'2. 다음 절차')]
        crop=with_caption((100,100,400,300),rows,595,842)
        self.assertLessEqual(crop[1],75);self.assertGreaterEqual(crop[3],331);self.assertLess(crop[3],350)
    def test_plain_paragraph_is_not_attached_as_a_picture_note(self):
        crop=with_caption((100,100,400,300),[((100,310,400,325),'다음의 별도 조치는 본문에서 규정한다.')],595,842)
        self.assertEqual(crop[3],309)
    def test_short_body_lines_above_are_not_captions_and_padding_cannot_cut_into_prose(self):
        crop=with_caption((100,100,400,300),[((95,80,405,96),'차이를 보인다.'),((100,304,400,319),'별도의 본문이다.')],595,842)
        self.assertGreater(crop[1],96);self.assertLess(crop[3],304)
    def test_native_prose_boxes_do_not_become_figures_but_short_diagram_labels_do(self):
        rows=[((100,110+i*20,400,125+i*20),'이 문장은 그림이 아니라 본문의 설명을 담은 문장입니다. 필요한 적용 조건을 확인합니다.') for i in range(5)]
        self.assertTrue(prose_raster((90,100,410,230),rows))
        labels=[(b,'기관 '+str(i)) for i,(b,_) in enumerate(rows)]
        self.assertFalse(prose_raster((90,100,410,230),labels))
if __name__=='__main__':unittest.main()
