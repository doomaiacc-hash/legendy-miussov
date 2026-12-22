(() => {
  const menuToggle = document.querySelector('.menu-toggle');
  const mainNav = document.querySelector('#main-nav');
  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
    mainNav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }));
  }

  const send = data => {
    if (!window.STATS_URL) return Promise.reject(new Error('not configured'));
    return fetch(window.STATS_URL, { method: 'POST', mode: 'no-cors', keepalive: true, body: JSON.stringify(data) });
  };
  let quizSent = false;

  // Одно посещение на вкладку
  let counted = false;
  try { counted = sessionStorage.getItem('visit') === '1'; } catch (e) {}
  if (!counted) {
    send({ type: 'visit', source: new URLSearchParams(location.search).get('src') })
      .then(() => { try { sessionStorage.setItem('visit', '1'); } catch (e) {} })
      .catch(() => {});
  }

  const share = document.querySelector('#share');
  if (share) {
    share.addEventListener('click', () => {
      const url = location.origin + location.pathname;
      if (navigator.share) navigator.share({ title: document.title, url }).catch(() => {});
      else if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(() => { share.textContent = 'Ссылка скопирована'; }).catch(() => {});
      }
    });
  }

  const quizForm = document.querySelector('#quiz-form');
  const quizButton = document.querySelector('#quiz-submit');
  const result = document.querySelector('#quiz-result');
  const answers = { q1: 'b', q2: 'a', q3: 'c', q4: 'b', q5: 'a' };
  const explanations = [
    'В 1880 году Московская городская дума постановила открыть мужское реальное училище на городские средства.',
    'Закладка здания на Миусской площади состоялась 23 мая 1898 года; занятия начались 1 июля в арендованном помещении.',
    'Торжественное открытие и освящение здания Московского промышленного училища прошло 24 февраля 1903 года.',
    'Первый выпуск Московского промышленного училища состоялся в 1906 году.',
    'В 1918 году Московское промышленное училище было преобразовано в Московский химический техникум.'
  ];

  if (quizForm && quizButton && result) {
    const showResult = (html) => {
      result.innerHTML = html;
      result.hidden = false;
      result.classList.add('is-visible');
      // Не вызываем scrollIntoView: результат появляется прямо под кнопкой,
      // а положение страницы остаётся неизменным.
    };

    const checkAnswers = () => {
      const unanswered = Object.keys(answers).filter(name =>
        !quizForm.querySelector(`input[name="${name}"]:checked`)
      );

      quizForm.querySelectorAll('.quiz-question').forEach(fieldset => {
        const name = fieldset.querySelector('input[type="radio"]')?.name;
        const missing = name && unanswered.includes(name);
        fieldset.classList.toggle('is-unanswered', Boolean(missing));
      });

      if (unanswered.length) {
        const count = unanswered.length;
        const word = count === 1 ? 'вопрос' : (count < 5 ? 'вопроса' : 'вопросов');
        showResult(`<strong>Осталось ответить на ${count} ${word}.</strong><p>Выбери вариант в каждом вопросе, затем проверь результат.</p>`);
        return;
      }

      let score = 0;
      const correctList = [];
      const lines = [];
      Object.entries(answers).forEach(([name, correct], index) => {
        const selected = quizForm.querySelector(`input[name="${name}"]:checked`);
        const isCorrect = selected?.value === correct;
        if (isCorrect) score++;
        correctList.push(isCorrect ? 1 : 0);
        lines.push(`<li><b>${index + 1}.</b> ${isCorrect ? 'Верно. ' : 'Правильный ответ: '}${explanations[index]}</li>`);
      });

      const headline = score === 5
        ? 'Отлично: 5 из 5!'
        : score >= 3
          ? `Хороший результат: ${score} из 5.`
          : `Результат: ${score} из 5. Есть что открыть заново.`;

      // Отправка статистики необязательна: отсутствие URL не должно ломать тест.
      if (!quizSent) {
        quizSent = true;
        send({ type: 'quiz', score, correct: correctList }).catch(() => {});
      }

      showResult(`<strong>${headline}</strong><p>Разбор ответов:</p><ol>${lines.join('')}</ol><p class="result-source">Тест составлен по материалам официальной исторической хроники РХТУ.</p>`);
    };

    quizButton.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      checkAnswers();
    });

    // Дополнительная защита для клавиатурной отправки формы.
    quizForm.addEventListener('submit', event => {
      event.preventDefault();
      event.stopPropagation();
      checkAnswers();
    }, true);

    quizForm.querySelectorAll('input[type="radio"]').forEach(input => {
      input.addEventListener('change', () => {
        const fieldset = input.closest('.quiz-question');
        if (fieldset) fieldset.classList.remove('is-unanswered');
      });
    });
  }

})();
