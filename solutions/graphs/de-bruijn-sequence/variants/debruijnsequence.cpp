// Problem: De Bruijn Sequence (Lyndon-word version)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1692
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/de-bruijn-sequence/debruijnsequence/
// Topic: de Bruijn sequence, Lyndon words (Fredricksen-Kessler-Maiorana)
// Idea: concatenating, in lexicographic order, the binary Lyndon words whose length divides n gives a de Bruijn
// cycle of length 2^n (the lexicographically smallest one). The FKM recursion generates the prenecklaces in order;
// a[1..n] holds the current one and p is the length of its longest Lyndon prefix. The linear answer is the cycle
// followed by its first n - 1 bits: 2^n + n - 1 bits in all. No graph is built.
// Complexity: O(2^n) time (amortized O(1) per bit), O(2^n) memory for the output, recursion depth n + 1.

#include <iostream>
#include <string>
#include <vector>

using namespace std;

int n;
vector<int> a;
string cyc;

void gen(int t, int p) {
    if (t > n) {
        if (n % p == 0)  // a[1..p] is a Lyndon word whose length divides n
            for (int i = 1; i <= p; ++i) cyc.push_back(char('0' + a[i]));
        return;
    }
    a[t] = a[t - p];
    gen(t + 1, p);
    if (a[t - p] == 0) {  // the only larger binary symbol is 1
        a[t] = 1;
        gen(t + 1, t);
    }
}

int main() {
    cin >> n;
    a.assign(n + 1, 0);
    gen(1, 1);
    string seq = cyc + cyc.substr(0, n - 1);
    cout << seq << '\n';
    return 0;
}
