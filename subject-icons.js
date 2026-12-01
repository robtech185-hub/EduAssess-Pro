/* أيقونات المواد — تُستخدم في صفحات الطالب وولي الأمر */
(function(){
  var B='assets/brand/icons/';
  var MAP=[
    [/رياض|حساب|جبر|هندسة|math/i,B+'icon-subject-math.png'],
    [/علوم|فيزياء|كيمياء|أحياء|احياء|science|physics|chem|bio/i,B+'icon-subject-science.png'],
    [/عرب|لغة|لغات|إنجليز|انجليز|فرنس|نحو|قراءة|language|english|french|arabic/i,B+'icon-subject-language.png'],
    [/جغراف|دراسات|geo/i,B+'icon-subject-geography.png'],
    [/تاريخ|history/i,B+'icon-subject-history.svg'],
    [/دين|قرآن|قران|إسلام|اسلام|تجويد|فقه|حديث|تفسير|religio/i,B+'icon-subject-religion.svg'],
    [/حاسب|برمج|تقنية|معلومات|computer|code|program/i,B+'icon-subject-computer.svg'],
    [/رسم|فن|art|draw/i,B+'icon-subject-art.svg']
  ];
  window.EduSubj={icon:function(name){name=String(name||'');for(var i=0;i<MAP.length;i++)if(MAP[i][0].test(name))return MAP[i][1];return B+'icon-book.png'},
    img:function(name,size){size=size||40;return '<img src="'+window.EduSubj.icon(name)+'" alt="" width="'+size+'" height="'+size+'" style="width:'+size+'px;height:'+size+'px;object-fit:contain;flex:none" loading="lazy">'}};
})();
