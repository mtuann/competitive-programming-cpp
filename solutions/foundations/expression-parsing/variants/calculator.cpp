// Problem: Calculator (KTH CSC Popup 2005)
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/calculator
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/expression-parsing/calculator/
// Variant: shunting-yard with two explicit stacks (values, operators), no recursion, so any nesting depth works.
// Precedence: '+' '-' = 1, '*' '/' = 2, unary minus 'u' = 3. A '-' is unary when it does not follow a number
// or ')'. Before pushing a binary operator, apply every stacked operator of precedence >= its own
// (left-to-right); a unary minus is pushed without popping (it is a prefix operator, right-associative).
// O(length) per line.
#include <cstdio>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

vector<double> vals;
vector<char> ops;

int prec(char op) { return op == 'u' ? 3 : (op == '*' || op == '/') ? 2 : (op == '+' || op == '-') ? 1 : 0; }

void apply_top() {
    char op = ops.back();
    ops.pop_back();
    if (op == 'u') {
        vals.back() = -vals.back();
        return;
    }
    double r = vals.back();
    vals.pop_back();
    double &l = vals.back();
    if (op == '+') l += r;
    else if (op == '-') l -= r;
    else if (op == '*') l *= r;
    else l /= r;
}

int main() {
    string s;
    while (getline(cin, s)) {
        vals.clear();
        ops.clear();
        bool operand_before = false;  // did the previous token end an operand (a number or ')')?
        bool any = false;
        for (size_t p = 0; p < s.size();) {
            char c = s[p];
            if (c == ' ') {
                ++p;
                continue;
            }
            any = true;
            if (c >= '0' && c <= '9') {
                double v = 0;
                while (p < s.size() && s[p] >= '0' && s[p] <= '9') v = v * 10 + (s[p++] - '0');
                vals.push_back(v);
                operand_before = true;
                continue;
            }
            ++p;
            if (c == '(') {
                ops.push_back('(');
                operand_before = false;
            } else if (c == ')') {
                while (ops.back() != '(') apply_top();
                ops.pop_back();
                operand_before = true;
            } else if (c == '-' && !operand_before) {
                ops.push_back('u');
            } else {  // binary + - * /
                while (!ops.empty() && ops.back() != '(' && prec(ops.back()) >= prec(c)) apply_top();
                ops.push_back(c);
                operand_before = false;
            }
        }
        if (!any) continue;  // a blank line is not a test case
        while (!ops.empty()) apply_top();
        printf("%.2f\n", vals.back() + 0.0);  // + 0.0 turns -0.0 into 0.0
    }
    return 0;
}
