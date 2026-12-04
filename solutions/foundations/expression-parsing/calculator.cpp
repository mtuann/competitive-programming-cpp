// Problem: Calculator (KTH CSC Popup 2005)
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/calculator
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/expression-parsing/calculator/
// Recursive descent with one function per precedence level, reading the line directly (one character of
// lookahead after skipping spaces):
//   expr   := term   (('+' | '-') term)*      a loop: left-associative, 5 - 3 - 2 = 0
//   term   := factor (('*' | '/') factor)*    a loop: 5 / 3 / 2 = (5 / 3) / 2
//   factor := '-' factor | number | '(' expr ')'
// A '-' is unary exactly where a factor starts. Division is real division (double).
// O(length) per line; recursion depth about 3 frames per open parenthesis.
#include <cstdio>
#include <iostream>
#include <string>

using namespace std;

string s;
size_t p;

char peek() {
    while (p < s.size() && s[p] == ' ') ++p;  // spaces may appear between any two tokens
    return p < s.size() ? s[p] : '\0';
}

double expr();

double factor() {
    char c = peek();
    if (c == '-') {  // unary minus: binds to the next factor only
        ++p;
        return -factor();
    }
    if (c == '(') {
        ++p;
        double v = expr();  // stops at the ')': its last peek() skipped the spaces
        ++p;                 // the matching ')'
        return v;
    }
    double v = 0;
    while (p < s.size() && s[p] >= '0' && s[p] <= '9') v = v * 10 + (s[p++] - '0');
    return v;
}

double term() {
    double v = factor();
    while (peek() == '*' || peek() == '/') {
        char op = s[p++];
        double r = factor();
        v = op == '*' ? v * r : v / r;
    }
    return v;
}

double expr() {
    double v = term();
    while (peek() == '+' || peek() == '-') {
        char op = s[p++];
        double r = term();
        v = op == '+' ? v + r : v - r;
    }
    return v;
}

int main() {
    while (getline(cin, s)) {
        p = 0;
        if (peek() == '\0') continue;  // a blank line is not a test case
        double v = expr();
        printf("%.2f\n", v + 0.0);  // + 0.0 turns -0.0 (e.g. 0 * -1) into 0.0
    }
    return 0;
}
