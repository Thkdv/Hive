const navButtons = document.querySelectorAll('nav button');
const sections = document.querySelectorAll('main section');

navButtons.forEach(button => {
    button.addEventListener('click', () => {

        sections.forEach(section => {
            section.classList.add('hidden');
        });

        const target = button.dataset.view;
        document.getElementById('view-' + target).classList.remove('hidden');

    });
});