// Problem: Is It Rated?
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/1510/I
// Topic: multiplicative weights, randomized weighted majority (Hedge with 0/1 losses)
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/multiplicative-weights/
// Idea: the other n participants are experts; Izzy may make at most 1.3 b + 100 mistakes, b = the best expert's.
// Expert i has weight e^{-eta * mistakes_i}; predict 1 with probability (weight of the experts saying 1) / (total).
// This is Hedge with 0/1 losses: the expected number of mistakes is at most (eta b + ln n) / (1 - e^{-eta}), which is
// 1.158 b + 26.7 for eta = 0.3 and n = 1000. The judge's inputs do not depend on Izzy's answers (an oblivious
// adversary), so the probabilities are fixed by the input and the mistakes are a sum of independent 0/1 variables;
// a Chernoff bound puts the chance of exceeding 1.3 b + 100 below e^{-15.3} per test (under 1e-4 for all 200 tests).
// A fixed seed is fine for the same reason. The DETERMINISTIC weighted majority is not enough: no deterministic rule
// can promise fewer than 2 b mistakes (two experts that always disagree). Weights are kept relative to the best
// expert through a table of e^{-eta k}, so nothing underflows.

#include <cmath>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    int n, m;
    cin >> n >> m;
    const double eta = 0.3;
    vector<double> w(m + 1);  // w[k] = e^{-eta k}: the weight of an expert k mistakes behind the best one
    for (int k = 0; k <= m; ++k) w[k] = exp(-eta * k);
    vector<int> wrong(n, 0);
    int best = 0;  // the smallest mistake count so far
    mt19937_64 rng(1510);
    uniform_real_distribution<double> coin(0.0, 1.0);
    string s;
    for (int round = 0; round < m; ++round) {
        cin >> s;
        double w1 = 0, total = 0;
        for (int i = 0; i < n; ++i) {
            double x = w[wrong[i] - best];
            total += x;
            if (s[i] == '1') w1 += x;
        }
        int guess = coin(rng) < w1 / total ? 1 : 0;
        cout << guess << endl;  // flush: the judge waits for the guess
        int outcome;
        cin >> outcome;
        best = m;
        for (int i = 0; i < n; ++i) {
            wrong[i] += (s[i] - '0') != outcome;
            best = min(best, wrong[i]);
        }
    }
    return 0;
}
