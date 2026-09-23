const question = [

    {
        "Q": "What is the Capital of India?",
        "Ans": "Delhi"
    },

    {
        "Q": "Which city is known as the Pink City of India?",
        "Ans": "Jaipur"
    },

    {
        "Q": "Which is the largest planet in our Solar System?",
        "Ans": "Jupiter"
    },

    {
        "Q": "Who is known as the Father of the Nation in India?",
        "Ans": "Mahatma Gandhi"
    },

    {
        "Q": "Which is the longest river in India?",
        "Ans": "Ganga"
    },

    {
        "Q": "How many continents are there in the world?",
        "Ans": "7"
    },

    {
        "Q": "Which is the largest ocean in the world?",
        "Ans": "Pacific Ocean"
    }

];

const answer = [

    {
        "A": "Delhi",
        "B": "Mumbai",
        "C": "Kolkata",
        "D": "Chennai"
    },

    {
        "A": "Lucknow",
        "B": "Jaipur",
        "C": "Agra",
        "D": "Jodhpur"
    },

    {
        "A": "Earth",
        "B": "Mars",
        "C": "Jupiter",
        "D": "Saturn"
    },

    {
        "A": "Jawaharlal Nehru",
        "B": "Mahatma Gandhi",
        "C": "Sardar Patel",
        "D": "B. R. Ambedkar"
    },

    {
        "A": "Yamuna",
        "B": "Godavari",
        "C": "Ganga",
        "D": "Narmada"
    },

    {
        "A": "5",
        "B": "6",
        "C": "7",
        "D": "8"
    },

    {
        "A": "Atlantic Ocean",
        "B": "Indian Ocean",
        "C": "Arctic Ocean",
        "D": "Pacific Ocean"
    }

];
let i = 0;

let ques = document.querySelector(".ques");
let answ = document.querySelector(".ans");

function loadQuestion() {

    ques.innerHTML = `
        <h1>Q${i + 1}:- ${question[i]["Q"]}</h1>
        <div class="nextbtn">
            <button id="nextq">Next</button>
        </div>
    `;

    answ.innerHTML = `
        <div class="op">
            <h2>A.</h2>
            <h2>${answer[i]["A"]}</h2>
        </div>

        <div class="op">
            <h2>B.</h2>
            <h2>${answer[i]["B"]}</h2>
        </div>

        <div class="op">
            <h2>C.</h2>
            <h2>${answer[i]["C"]}</h2>
        </div>

        <div class="op">
            <h2>D.</h2>
            <h2>${answer[i]["D"]}</h2>
        </div>
    `;
}

loadQuestion();

let c = 0 ;

document.querySelector(".ans").addEventListener("click", function (event) {

    const option = event.target.closest(".op");

    if (option) {
        const secondH2 = option.querySelector("h2:nth-child(2)");
        if (secondH2.innerText=== question[i]["Ans"]) {
            option.classList.add("correct");
            option.classList.remove("op");
            document.querySelectorAll(".op").forEach(op => {
                op.style.pointerEvents = "none";
            });
            document.querySelector("#nextq").style.display = "block";
            i++;
            c++;
        }
        else {
            option.classList.add("wrong");
            option.classList.remove("op");
            document.querySelectorAll(".op").forEach(op => {
                op.style.pointerEvents = "none";
            });
            document.querySelector("#nextq").style.display = "block";
            i++;
        }
    }
}

);



ques.addEventListener("click", (event) => {

    if (event.target.id === "nextq") {

        if (i < question.length) {
            loadQuestion();
        } 
        else {
            ques.innerHTML = `<h1>Quiz Completed!</h1>
            <h1>Correct Answer :- ${c}/${question.length}</h1>`;
            answ.innerHTML = "";
        }

    }

});